import base.{type Base, type Hash, type Node, Node}

import gleam/bool
import gleam/dict
import gleam/int
import gleam/list
import gleam/result

pub type Element(a) {
  Id(String)
  Do(f: a, args: List(a))
  DoR(arg: a, f: a, args: List(a))
  With(id: List(a), continue: a)
  Pair(a: a, b: a)
  If(cases: List(a))
  Try(id: a, cases: List(a), continue: a)
  Text(a)
  Unknown(String, List(a))
}

pub type Tag {
  TagId
  TagDo
  TagDoR
  TagWith
  TagPair
  TagIf
  TagTry
  TagText
  TagUnknown
}

pub fn tag(element) {
  case element {
    Id(_) -> TagId
    Do(_, _) -> TagDo
    DoR(_, _, _) -> TagDoR
    With(_, _) -> TagWith
    Pair(_, _) -> TagPair
    If(_) -> TagIf
    Try(_, _, _) -> TagTry
    Text(_) -> TagText
    Unknown(_, _) -> TagUnknown
  }
}

pub fn decode(node: Node) {
  decode_node(node.tag, node.kids)
}

// #(69, "blep") |> try
//   #(0, i64.to_string)
//   #(1, f64.to_string)
// fn(x) {x}

pub fn decode_node(tag, kids) {
  case tag, kids {
    id, [] -> Id(id)
    ".", [f, ..args] -> Do(f, args)
    ">", [arg, f, ..args] -> DoR(arg, f, args)
    ",", [a, b] -> Pair(a, b)
    "if", [_, ..] -> If(kids)
    "try", [id, ..not_id] -> {
      let assert Ok(#(continue, cases)) = not_id |> base.last
      Try(id, cases, continue)
    }
    "\\", [_, ..] -> {
      let assert Ok(#(continue, ids)) = kids |> base.last
      With(ids, continue)
    }
    "text", [x] -> Text(x)
    _, _ -> Unknown(tag, kids)
  }
}

pub fn encode(element) {
  case element {
    Id(id) -> Node(id, [])
    Do(f, args) -> Node(".", args |> list.prepend(f))
    DoR(arg, f, args) -> Node(">", args |> list.prepend(f) |> list.prepend(arg))
    With(ids, continue) -> Node("\\", list.flatten([ids, [continue]]))
    Pair(a, b) -> Node(",", [a, b])
    If(cases) -> Node("if", cases)
    Try(id, cases, continue) ->
      Node("try", list.flatten([[id], cases, [continue]]))
    Text(x) -> Node("text", [x])
    Unknown(tag, kids) -> Node(tag, kids)
  }
}

// pub fn subst(hash: Hash, id, value, base: Base) {
//   use node <- result.try(
//     base.terms |> dict.get(hash) |> result.replace_error("subst: not found"),
//   )
//   use #(node, base) <- result.try(node |> subst_node(id, value, base))
//   let id = base.hash(node)
//   use <- bool.guard(id == hash, Ok(#(hash, base)))
//   let terms = base.terms |> dict.insert(id, node)
//   let base = base.Base(..base, terms:)
//   #(id, base) |> Ok
// }

// pub fn subst_node(node: Node, id, value, base) {
//   let subst_step = fn(acc, x) {
//     let #(xs, base) = acc
//     use #(x, base) <- result.try(x |> subst(id, value, base))
//     let xs = xs |> list.prepend(x)
//     #(xs, base) |> Ok
//   }
//   let fold = fn(xs) {
//     use #(xs, base) <- result.try(xs |> list.try_fold(#([], base), subst_step))
//     #(xs |> list.reverse, base) |> Ok
//   }
//   case decode(node) {
//     Id(node_id) -> {
//       use <- bool.guard(node_id == id, Ok(value))
//       #(node, base) |> Ok
//     }
//     Do(f, args) -> {
//       use #(f, base) <- result.try(f |> subst(id, value, base))
//       use #(args, base) <- result.try(args |> fold)
//       let node = Do(f, args) |> encode
//       #(node, base) |> Ok
//     }
//     With(ids, continue) -> {
//       use <- bool.guard(ids |> list.contains(id), Ok(#(node, base)))
//       use #(continue, base) <- result.try(continue |> subst(id, value, base))
//       let node = With(ids, continue) |> encode
//       #(node, base) |> Ok
//     }
//     Pair(a, b) -> {
//       use #(a, base) <- result.try(a |> subst(id, value, base))
//       use #(b, base) <- result.try(b |> subst(id, value, base))
//       let node = Pair(a, b) |> encode
//       #(node, base) |> Ok
//     }
//     If(cases) -> {
//       use #(cases, base) <- result.try(cases |> fold)
//       let node = If(cases) |> encode
//       #(node, base) |> Ok
//     }
//     Data(_string) -> {
//       #(node, base) |> Ok
//     }
//     Unknown(node) -> {
//       #(node, base) |> Ok
//     }
//   }
// }

fn fold_base(xs, f, base, ctx) {
  let step = fn(acc, x) {
    let #(xs, base) = acc
    use #(x, base) <- result.try(f(x, base, ctx))
    #(xs |> list.prepend(x), base) |> Ok
  }
  use #(xs, base) <- result.try(xs |> list.try_fold(#([], base), step))
  #(xs |> list.reverse, base) |> Ok
}

pub fn default_ctx() {
  let xs = [#("no", Id("0") |> encode), #("ok", Id("1") |> encode)]
  dict.from_list(xs)
}

pub fn run_node(node, base, ctx) {
  use #(node, base): #(_, Base) <- result.try(case decode(node) {
    Id(id) -> {
      let node = ctx |> dict.get(id) |> result.unwrap(node)
      #(node, base) |> Ok
    }
    Do(f, args) -> {
      use #(f, base) <- result.try(f |> run(base, ctx))
      use #(args, base) <- result.try(args |> fold_base(run, base, ctx))
      run_reduce(f, args, base, ctx)
    }
    DoR(arg, f, args) -> {
      use #(f, base) <- result.try(f |> run(base, ctx))
      use #(args, base) <- result.try(
        args |> list.prepend(arg) |> fold_base(run, base, ctx),
      )
      run_reduce(f, args, base, ctx)
    }
    With(ids, continue) -> {
      use #(ids, base) <- result.try(ids |> fold_base(run, base, ctx))
      use ids <- result.try(ids |> list.try_map(id))
      let ctx = ctx |> dict.drop(ids)
      use #(continue, base) <- result.try(continue |> run(base, ctx))
      let node = With(ids, base.hash(continue)) |> encode
      #(node, base) |> Ok
    }
    Pair(a, b) -> {
      use #(a, base) <- result.try(a |> run(base, ctx))
      use #(b, base) <- result.try(b |> run(base, ctx))
      let node = Pair(base.hash(a), base.hash(b)) |> encode
      #(node, base) |> Ok
    }
    If(cases) -> {
      use #(cases, base) <- result.try(cases |> fold_base(run, base, ctx))
      let node = If(cases |> list.map(base.hash)) |> encode
      #(node, base) |> Ok
    }
    Try(id, cases, continue) -> {
      use #(id, base) <- result.try(run(id, base, ctx))
      use #(cases, base) <- result.try(cases |> fold_base(run, base, ctx))
      use #(continue, base) <- result.try(run(continue, base, ctx))
      let node =
        Try(
          id |> base.hash,
          cases |> list.map(base.hash),
          continue |> base.hash,
        )
        |> encode
      #(node, base) |> Ok
    }
    Text(x) -> {
      use #(x, base) <- result.try(x |> run(base, ctx))
      use x <- result.try(x |> id)
      let node = Text(x) |> encode
      #(node, base) |> Ok
    }
    Unknown(_tag, _kids) -> Error("unknown")
  })
  let terms = base.terms |> dict.insert(base.hash(node), node)
  let base = base.Base(..base, terms:)
  #(node, base) |> Ok
}

pub fn run(hash, base: Base, ctx) {
  use node <- result.try(
    base.terms |> dict.get(hash) |> result.replace_error("run: miss: " <> hash),
  )
  run_node(node, base, ctx)
}

pub fn run_reduce(f, xs, base, ctx) {
  case decode(f), xs {
    With(ids, continue), _ -> {
      use #(ids, base) <- result.try(ids |> fold_base(run, base, ctx))
      use ids <- result.try(ids |> list.try_map(id))
      let new_ctx =
        list.zip(ids, xs)
        |> list.fold(ctx, fn(ctx, pair) {
          let #(id, x) = pair
          ctx |> dict.insert(id, x)
        })
      run(continue, base, new_ctx)
    }
    If(cases), [x] -> {
      use #(cases, base) <- result.try(cases |> fold_base(run, base, ctx))
      use cases <- result.try(cases |> list.try_map(pair))
      use #(x, base) <- result.try(run_node(x, base, ctx))
      use #(tag, value) <- result.try(pair(x))
      use f <- result.try(
        cases
        |> list.key_find(tag)
        |> result.replace_error("case"),
      )
      use #(f, base) <- result.try(run(f, base, ctx))
      use #(value, base) <- result.try(run(value, base, ctx))
      run_reduce(f, [value], base, ctx)
    }
    Try(id, cases, continue), [x] -> {
      use #(cases, base) <- result.try(cases |> fold_base(run, base, ctx))
      use cases <- result.try(cases |> list.try_map(pair))
      use #(x, base) <- result.try(run_node(x, base, ctx))
      use #(tag, value) <- result.try(pair(x))
      let try = case cases |> list.key_find(tag) {
        Ok(f) -> run(f, base, ctx)
        _ -> {
          let f = With([id], continue) |> encode
          Ok(#(f, base))
        }
      }
      use #(f, base) <- result.try(try)
      use #(value, base) <- result.try(run(value, base, ctx))
      run_reduce(f, [value], base, ctx)
    }
    Id("+"), [a, b] -> {
      use a <- result.try(i64(a))
      use b <- result.try(i64(b))
      let node = Id(int.to_string(a + b)) |> encode
      #(node, base) |> Ok
    }
    Id("*"), [a, b] -> {
      use a <- result.try(i64(a))
      use b <- result.try(i64(b))
      let node = Id(int.to_string(a * b)) |> encode
      #(node, base) |> Ok
    }
    Id("no"), [x] -> {
      let zero = Id("0") |> encode
      let terms = base.terms |> dict.insert(base.hash(zero), zero)
      let base = base.Base(..base, terms:)
      let node = Pair(base.hash(zero), base.hash(x)) |> encode
      #(node, base) |> Ok
    }
    Id("ok"), [x] -> {
      let one = Id("1") |> encode
      let terms = base.terms |> dict.insert(base.hash(one), one)
      let base = base.Base(..base, terms:)
      let node = Pair(base.hash(one), base.hash(x)) |> encode
      #(node, base) |> Ok
    }
    // _, [arg, ..args] -> {
    //   let node =
    //     DoR(arg |> base.hash, f |> base.hash, args |> list.map(base.hash))
    //     |> encode
    //   #(node, base) |> Ok
    // }
    // _, _ -> Error("no args")
    _, _ -> {
      let node =
        Do(f |> base.hash, xs |> list.map(base.hash))
        |> encode
      #(node, base) |> Ok
    }
  }
}

pub fn i64(x) {
  use x <- result.try(x |> id)
  int.parse(x) |> result.replace_error("i64")
}

pub fn id(x) {
  case decode(x) {
    Id(x) -> Ok(x)
    _ -> Error("id")
  }
}

pub fn pair(x) {
  case decode(x) {
    Pair(a, b) -> Ok(#(a, b))
    _ -> Error("pair")
  }
}
