import gleam/dict.{type Dict}
import gleam/list
import gleam/result
import gleam/string

pub type Hash =
  String

pub type Node {
  Node(tag: String, kids: List(Hash))
}

pub type Base {
  Base(terms: Dict(Hash, Node), names: Dict(Hash, String))
}

pub type Zip {
  Zip(tag: String, before: List(Hash), after: List(Hash))
}

pub type Nav {
  Nav(now: Node, history: List(Zip))
}

pub fn hash(node: Node) {
  node.tag <> string.join(node.kids, "")
}

pub fn migrate(base: Base, other: Base) {
  let terms = base.terms |> dict.merge(other.terms)
  let names = base.names |> dict.merge(other.names)
  Base(terms:, names:)
}

pub fn first(xs) {
  case xs {
    [first, ..rest] -> Ok(#(first, rest))
    _ -> Error(Nil)
  }
}

pub fn last(xs) {
  let n = list.length(xs)
  use last <- result.try(xs |> list.last)
  let init = list.take(xs, n - 1)
  #(last, init) |> Ok
}

pub fn up(nav: Nav, base: Base) {
  use #(zip, rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  let id = hash(nav.now)
  let terms = base.terms |> dict.insert(id, nav.now)
  let base = Base(..base, terms:)
  let kids = list.flatten([zip.before, [hash(nav.now)], zip.after])
  let now = Node(zip.tag, kids)
  let nav = Nav(now, rest)
  #(nav, base) |> Ok
}

pub fn down(nav: Nav, base: Base) {
  use #(first, rest) <- result.try(
    nav.now.kids |> first |> result.replace_error("kids empty"),
  )
  use node <- result.try(
    base.terms |> dict.get(first) |> result.replace_error("term not found"),
  )
  let new = Zip(nav.now.tag, [], rest)
  let nav = Nav(node, [new, ..nav.history])
  #(nav, base) |> Ok
}

pub fn left(nav: Nav, base: Base) {
  use #(Zip(tag, before, after), rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  use #(last, init) <- result.try(
    before |> last |> result.replace_error("before empty"),
  )
  let zip = Zip(tag, init, [hash(nav.now), ..after])
  use node <- result.try(
    base.terms |> dict.get(last) |> result.replace_error("term not found"),
  )
  let nav = Nav(node, [zip, ..rest])
  #(nav, base) |> Ok
}

pub fn right(nav: Nav, base: Base) {
  use #(Zip(tag, before, after), rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  use #(first, tail) <- result.try(
    after |> first |> result.replace_error("after empty"),
  )
  let zip = Zip(tag, list.flatten([before, [hash(nav.now)]]), tail)
  use node <- result.try(
    base.terms |> dict.get(first) |> result.replace_error("term not found"),
  )
  let nav = Nav(node, [zip, ..rest])
  #(nav, base) |> Ok
}

pub fn up_insert(nav: Nav, base: Base) {
  let id = hash(nav.now)
  let terms = base.terms |> dict.insert(id, nav.now)
  let base = Base(..base, terms:)
  let nav = Nav(..nav, now: Node("", [id]))
  #(nav, base) |> Ok
}

pub fn down_insert(nav: Nav, base) {
  let zip = Zip(nav.now.tag, nav.now.kids, [])
  let nav = Nav(Node("", []), [zip, ..nav.history])
  #(nav, base) |> Ok
}

pub fn left_insert(nav: Nav, base: Base) {
  use #(zip, rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  let id = hash(nav.now)
  let terms = base.terms |> dict.insert(id, nav.now)
  let base = Base(..base, terms:)
  let after = zip.after |> list.prepend(id)
  let zip = Zip(zip.tag, zip.before, after)
  let nav = Nav(Node("", []), [zip, ..rest])
  #(nav, base) |> Ok
}

pub fn right_insert(nav: Nav, base: Base) {
  use #(zip, rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  let id = hash(nav.now)
  let terms = base.terms |> dict.insert(id, nav.now)
  let base = Base(..base, terms:)
  let before = list.flatten([zip.before, [id]])
  let zip = Zip(zip.tag, before, zip.after)
  let nav = Nav(Node("", []), [zip, ..rest])
  #(nav, base) |> Ok
}

pub fn up_delete(nav: Nav) {
  use #(zip, rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  let kids = list.flatten([zip.before, zip.after])
  Nav(Node(zip.tag, kids), rest) |> Ok
  // Nav(..nav, history: []) |> Ok
}

pub fn down_delete(nav: Nav) {
  use #(_, init) <- result.try(
    nav.now.kids |> last |> result.replace_error("kids empty"),
  )
  let now = Node(..nav.now, kids: init)
  Nav(..nav, now:) |> Ok
}

pub fn left_delete(nav: Nav) {
  use #(zip, rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  use #(_, init) <- result.try(
    zip.before |> last |> result.replace_error("before empty"),
  )
  let zip = Zip(..zip, before: init)
  Nav(..nav, history: [zip, ..rest]) |> Ok
}

pub fn right_delete(nav: Nav) {
  use #(zip, rest) <- result.try(
    nav.history |> first |> result.replace_error("history empty"),
  )
  use #(_, tail) <- result.try(
    zip.after |> first |> result.replace_error("before empty"),
  )
  let zip = Zip(..zip, after: tail)
  Nav(..nav, history: [zip, ..rest]) |> Ok
}
