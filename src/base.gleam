import gleam/dict.{type Dict}
import gleam/list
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
  Nav(now: #(Hash, Node), history: List(#(Hash, Zip)))
}

pub fn hash(node: Node) {
  node.tag <> string.join(node.kids, "")
}

pub fn up(nav: Nav, _base) {
  case nav.history {
    [#(hash, zip), ..rest] -> {
      let #(now_hash, _) = nav.now
      let kids = list.flatten([zip.before, [now_hash], zip.after])
      let now = #(hash, Node(zip.tag, kids))
      Nav(now, rest)
    }
    _ -> nav
  }
}

pub fn up_insert(nav: Nav, base: Base) {
  let #(id, _node) = nav.now
  let new = Node("", [id])
  let now = #(hash(new), new)
  let nav = Nav(..nav, now:)
  let terms = base.terms |> dict.insert(hash(new), new)
  let base = Base(..base, terms:)
  #(nav, base)
}

pub fn down(nav: Nav, base: Base) {
  let #(hash, node) = nav.now
  case node.kids {
    [first, ..rest] -> {
      case base.terms |> dict.get(first) {
        Ok(first_node) -> {
          let now = #(first, first_node)
          let new = #(hash, Zip(node.tag, [], rest))
          Nav(now, [new, ..nav.history])
        }
        _ -> nav
      }
    }
    _ -> nav
  }
}

pub fn down_insert(nav: Nav, base) {
  let #(_id, node) = nav.now
  let new = Node("", [])
  let now = #(hash(new), new)
  let kids = list.flatten([node.kids, [hash(new)]])
  let parent = Node(node.tag, kids)
  let zip = Zip(node.tag, node.kids, [])
  let history = [#(hash(parent), zip), ..nav.history]
  let nav = Nav(now, history)
  #(nav, base)
}

pub fn left(nav: Nav, base: Base) {
  let #(now_hash, _) = nav.now
  case nav.history {
    [#(hash, Zip(tag, before, after)), ..rest] -> {
      case list.last(before) {
        Ok(last) -> {
          let n = list.length(before)
          let init = list.take(before, n - 1)
          let zip = Zip(tag, init, [now_hash, ..after])
          case base.terms |> dict.get(last) {
            Ok(node) -> Nav(#(last, node), [#(hash, zip), ..rest])
            _ -> nav
          }
        }
        _ -> nav
      }
    }
    _ -> nav
  }
}

pub fn left_insert(nav: Nav, base) {
  case nav.history {
    [#(_hash, zip), ..rest] -> {
      let #(id, _node) = nav.now
      let new = Node("", [])
      let now = #(hash(new), new)
      let kids = list.flatten([zip.before, [hash(new), id], zip.after])
      let parent = Node(zip.tag, kids)
      let zip = Zip(zip.tag, zip.before, zip.after |> list.prepend(id))
      let history = [#(hash(parent), zip), ..rest]
      let nav = Nav(now, history)
      #(nav, base)
    }
    _ -> #(nav, base)
  }
}

pub fn right(nav: Nav, base: Base) {
  let #(now_hash, _) = nav.now
  case nav.history {
    [#(hash, Zip(tag, before, after)), ..rest] -> {
      case list.first(after) {
        Ok(first) -> {
          let tail = list.drop(after, 1)
          let zip = Zip(tag, list.flatten([before, [now_hash]]), tail)
          case base.terms |> dict.get(first) {
            Ok(node) -> Nav(#(first, node), [#(hash, zip), ..rest])
            _ -> nav
          }
        }
        _ -> nav
      }
    }
    _ -> nav
  }
}

pub fn right_insert(nav: Nav, base) {
  case nav.history {
    [#(_hash, zip), ..rest] -> {
      let #(id, _node) = nav.now
      let new = Node("", [])
      let now = #(hash(new), new)
      let kids = list.flatten([zip.before, [id, hash(new)], zip.after])
      let parent = Node(zip.tag, kids)
      let before = list.flatten([zip.before, [id]])
      let zip = Zip(zip.tag, before, zip.after)
      let history = [#(hash(parent), zip), ..rest]
      let nav = Nav(now, history)
      #(nav, base)
    }
    _ -> #(nav, base)
  }
}
