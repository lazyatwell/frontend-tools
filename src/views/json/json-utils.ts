// JSON 工具箱的纯函数逻辑：解析定位、键排序、JSON -> TypeScript、结构化 Diff、语法高亮

export type ParseResult = { ok: true; value: unknown } | { ok: false; message: string; line?: number; column?: number }

const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/

export const isValidIdentifier = (key: string): boolean => IDENT_RE.test(key)

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const hasOwn = (obj: object, key: string): boolean => Object.prototype.hasOwnProperty.call(obj, key)

/**
 * 解析 JSON，失败时尽量从错误信息中提取行列号
 * （Chrome/Node 提供 "(line x column y)" 或 "at position n"，Firefox 提供 "at line x column y"）
 */
export function parseJson(text: string): ParseResult {
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    let line: number | undefined
    let column: number | undefined
    const lineCol = message.match(/line (\d+),? column (\d+)/i)
    const pos = message.match(/position (\d+)/i)
    if (lineCol) {
      line = Number(lineCol[1])
      column = Number(lineCol[2])
    } else if (pos) {
      const index = Math.min(Number(pos[1]), Math.max(text.length - 1, 0))
      const before = text.slice(0, index)
      line = before.split('\n').length
      column = index - before.lastIndexOf('\n')
    }
    return { ok: false, message, line, column }
  }
}

/** 递归按字典序排序对象键 */
export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep)
  if (isPlainObject(value)) {
    const sorted: Record<string, unknown> = {}
    for (const key of Object.keys(value).sort()) {
      // 用 defineProperty 写入，避免 "__proto__" 这类键名触发原型赋值而丢失
      Object.defineProperty(sorted, key, {
        value: sortKeysDeep(value[key]),
        enumerable: true,
        writable: true,
        configurable: true,
      })
    }
    return sorted
  }
  return value
}

// ---------- JSON -> TypeScript ----------

type TypeDesc =
  | { kind: 'string' | 'number' | 'boolean' | 'null' | 'unknown' }
  | { kind: 'array'; element: TypeDesc }
  | { kind: 'object'; props: Map<string, TypeDesc>; optional: Set<string> }
  | { kind: 'union'; members: TypeDesc[] }

function inferType(value: unknown): TypeDesc {
  if (value === null) return { kind: 'null' }
  if (Array.isArray(value)) {
    let element: TypeDesc = { kind: 'unknown' }
    for (const item of value) element = mergeTypes(element, inferType(item))
    return { kind: 'array', element }
  }
  if (isPlainObject(value)) {
    const props = new Map<string, TypeDesc>()
    for (const [key, item] of Object.entries(value)) props.set(key, inferType(item))
    return { kind: 'object', props, optional: new Set() }
  }
  const t = typeof value
  if (t === 'string' || t === 'number' || t === 'boolean') return { kind: t }
  return { kind: 'unknown' }
}

/** 合并数组元素中出现的多个对象结构：缺失的键标记为可选，类型不同的键合并为联合类型 */
function mergeObjects(a: Extract<TypeDesc, { kind: 'object' }>, b: Extract<TypeDesc, { kind: 'object' }>): TypeDesc {
  const props = new Map<string, TypeDesc>()
  const optional = new Set<string>([...a.optional, ...b.optional])
  for (const [key, aType] of a.props) {
    const bType = b.props.get(key)
    if (bType === undefined) {
      props.set(key, aType)
      optional.add(key)
    } else {
      props.set(key, mergeTypes(aType, bType))
    }
  }
  for (const [key, bType] of b.props) {
    if (!a.props.has(key)) {
      props.set(key, bType)
      optional.add(key)
    }
  }
  return { kind: 'object', props, optional }
}

function mergeTypes(a: TypeDesc, b: TypeDesc): TypeDesc {
  if (a.kind === 'unknown') return b
  if (b.kind === 'unknown') return a
  if (a.kind === 'array' && b.kind === 'array') return { kind: 'array', element: mergeTypes(a.element, b.element) }
  if (a.kind === 'object' && b.kind === 'object') return mergeObjects(a, b)
  if (a.kind === b.kind && a.kind !== 'union') return a
  const members: TypeDesc[] = []
  const addMember = (desc: TypeDesc) => {
    for (const member of desc.kind === 'union' ? desc.members : [desc]) {
      const existing = members.findIndex(m => m.kind === member.kind)
      if (existing >= 0 && (member.kind === 'object' || member.kind === 'array')) {
        members[existing] = mergeTypes(members[existing], member)
      } else if (existing < 0) {
        members.push(member)
      }
    }
  }
  addMember(a)
  addMember(b)
  return members.length === 1 ? members[0] : { kind: 'union', members }
}

function toPascalCase(name: string): string {
  const words = name.match(/[A-Za-z0-9]+/g)
  if (!words) return ''
  const pascal = words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return /^[A-Za-z_$]/.test(pascal) ? pascal : `T${pascal}`
}

/** 从 JSON 值生成 TypeScript 接口声明 */
export function jsonToTs(value: unknown, rootName: string): string {
  const interfaces: { name: string; fields: string[] }[] = []
  const usedNames = new Set<string>()

  const reserveName = (hint: string): string => {
    const base = toPascalCase(hint) || 'Item'
    let name = base
    let suffix = 2
    while (usedNames.has(name)) name = `${base}${suffix++}`
    usedNames.add(name)
    return name
  }

  const typeToString = (desc: TypeDesc, nameHint: string): string => {
    switch (desc.kind) {
      case 'string':
      case 'number':
      case 'boolean':
      case 'null':
      case 'unknown':
        return desc.kind
      case 'array': {
        const inner = typeToString(desc.element, nameHint)
        return desc.element.kind === 'union' ? `(${inner})[]` : `${inner}[]`
      }
      case 'union':
        return desc.members.map(member => typeToString(member, nameHint)).join(' | ')
      case 'object': {
        const name = reserveName(nameHint)
        const record = { name, fields: [] as string[] }
        interfaces.push(record)
        for (const [key, propType] of desc.props) {
          const optionalMark = desc.optional.has(key) ? '?' : ''
          const safeKey = isValidIdentifier(key) ? key : JSON.stringify(key)
          record.fields.push(`  ${safeKey}${optionalMark}: ${typeToString(propType, key)}`)
        }
        return name
      }
    }
  }

  const root = inferType(value)
  const aliases: string[] = []
  if (root.kind === 'object') {
    typeToString(root, toPascalCase(rootName) || 'Root')
  } else {
    const aliasName = toPascalCase(rootName) || 'Root'
    usedNames.add(aliasName)
    aliases.push(`export type ${aliasName} = ${typeToString(root, `${aliasName}Item`)}`)
  }
  const blocks = interfaces.map(record =>
    record.fields.length
      ? `export interface ${record.name} {\n${record.fields.join('\n')}\n}`
      : `export interface ${record.name} {}`
  )
  return `${[...aliases, ...blocks].join('\n\n')}\n`
}

// ---------- 结构化 Diff ----------

export type DiffKind = 'added' | 'removed' | 'changed'

export interface DiffEntry {
  path: string
  kind: DiffKind
  left?: string
  right?: string
}

const PREVIEW_LIMIT = 80

function preview(value: unknown): string {
  const text = JSON.stringify(value) ?? 'undefined'
  return text.length > PREVIEW_LIMIT ? `${text.slice(0, PREVIEW_LIMIT - 1)}…` : text
}

/** 递归对比两个 JSON 值，输出按 JSONPath 定位的差异列表（数组按索引对比） */
export function diffJson(a: unknown, b: unknown): DiffEntry[] {
  const entries: DiffEntry[] = []
  walkDiff(a, b, '$', entries)
  return entries
}

function walkDiff(a: unknown, b: unknown, path: string, entries: DiffEntry[]): void {
  if (Object.is(a, b)) return
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    for (const key of keys) {
      const childPath = isValidIdentifier(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`
      if (!hasOwn(a, key)) entries.push({ path: childPath, kind: 'added', right: preview(b[key]) })
      else if (!hasOwn(b, key)) entries.push({ path: childPath, kind: 'removed', left: preview(a[key]) })
      else walkDiff(a[key], b[key], childPath, entries)
    }
    return
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const max = Math.max(a.length, b.length)
    for (let i = 0; i < max; i++) {
      const childPath = `${path}[${i}]`
      if (i >= a.length) entries.push({ path: childPath, kind: 'added', right: preview(b[i]) })
      else if (i >= b.length) entries.push({ path: childPath, kind: 'removed', left: preview(a[i]) })
      else walkDiff(a[i], b[i], childPath, entries)
    }
    return
  }
  entries.push({ path, kind: 'changed', left: preview(a), right: preview(b) })
}

// ---------- 语法高亮 ----------

const TOKEN_RE =
  /("(?:\\u[0-9a-fA-F]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\btrue\b|\bfalse\b|\bnull\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g

/** 对格式化后的 JSON 文本做 HTML 转义并包裹着色 span，可安全用于 v-html */
export function highlightJson(json: string): string {
  const escaped = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return escaped.replace(TOKEN_RE, token => {
    let cls: string
    if (token.startsWith('"')) cls = token.endsWith(':') ? 'tok-key' : 'tok-str'
    else if (token === 'true' || token === 'false') cls = 'tok-bool'
    else if (token === 'null') cls = 'tok-null'
    else cls = 'tok-num'
    return `<span class="${cls}">${token}</span>`
  })
}

// ---------- 体积统计 ----------

const encoder = new TextEncoder()

export const byteSize = (text: string): number => encoder.encode(text).length

export function formatBytes(count: number): string {
  if (count < 1024) return `${count} B`
  if (count < 1024 * 1024) return `${(count / 1024).toFixed(1)} KB`
  return `${(count / (1024 * 1024)).toFixed(1)} MB`
}

// ---------- 节点计数（树形视图的性能保护） ----------

/** 统计 JSON 值的节点总数，超过 limit 提前终止并返回 limit + 1 */
export function countJsonNodes(value: unknown, limit: number): number {
  let count = 0
  const walk = (v: unknown): boolean => {
    count++
    if (count > limit) return false
    if (Array.isArray(v)) {
      for (const item of v) if (!walk(item)) return false
    } else if (isPlainObject(v)) {
      for (const key of Object.keys(v)) if (!walk(v[key])) return false
    }
    return true
  }
  walk(value)
  return count
}

// ---------- 格式化行数统计（树形视图行号用） ----------

const lineCountCache = new WeakMap<object, number>()

/** 统计值在 JSON.stringify(value, null, indent) 输出中占用的行数（与缩进宽度无关），容器结果带缓存 */
export function countFormattedLines(value: unknown): number {
  if (Array.isArray(value)) {
    const cached = lineCountCache.get(value)
    if (cached !== undefined) return cached
    const total = value.length === 0 ? 1 : value.reduce<number>((sum, item) => sum + countFormattedLines(item), 2)
    lineCountCache.set(value, total)
    return total
  }
  if (isPlainObject(value)) {
    const cached = lineCountCache.get(value)
    if (cached !== undefined) return cached
    const values = Object.values(value)
    const total = values.length === 0 ? 1 : values.reduce<number>((sum, item) => sum + countFormattedLines(item), 2)
    lineCountCache.set(value, total)
    return total
  }
  return 1
}
