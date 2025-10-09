import base.{type Base, type Hash, type Node, Node}

import gleam/bool
import gleam/dict
import gleam/int
import gleam/list
import gleam/result

pub type Element {
  Id(id: Hash)
  Do(f: Hash, args: List(Hash))
  With(id: List(Hash), continue: Hash)
  Data(String)
  Unknown(Node)
}

pub fn decode(node: Node) {
  case node.tag, node.kids {
    "id", [id] -> Id(id)
    "do", [f, ..args] -> Do(f, args)
    "with", [_, ..] -> {
      let n = node.kids |> list.length
      let assert #(ids, [continue]) = node.kids |> list.split(n - 1)
      With(ids, continue)
    }
    x, [] -> Data(x)
    _, _ -> Unknown(node)
  }
}

pub fn run_node(node, base, ctx) {
  case decode(node) {
    Id(id) -> {
      use id <- result.try(id |> run(base, ctx) |> result.try(data))
      ctx |> dict.get(id) |> result.replace_error("ctx")
    }
    Do(f, args) -> {
      use f <- result.try(f |> run(base, ctx))
      use args <- result.try(args |> list.try_map(run(_, base, ctx)))
      run_reduce(f, args, base, ctx)
    }
    Unknown(node) -> Error("invalid")
    _ -> Ok(node)
  }
}

pub fn run(hash, base: Base, ctx) {
  use node <- result.try(
    base.terms |> dict.get(hash) |> result.replace_error("not found hash"),
  )
  run_node(node, base, ctx)
}

pub fn run_reduce(f, xs, base, ctx) {
  case decode(f), xs {
    With(ids, continue), _ -> {
      use ids <- result.try(ids |> list.try_map(run(_, base, ctx)))
      use ids <- result.try(ids |> list.try_map(data))
      let new_ctx =
        list.zip(ids, xs)
        |> list.fold(ctx, fn(ctx, pair) {
          let #(id, x) = pair
          ctx |> dict.insert(id, x)
        })
      run(continue, base, new_ctx)
    }
    Data("+"), [a, b] -> {
      use a <- result.try(run_node(a, base, ctx) |> result.try(data))
      use b <- result.try(run_node(b, base, ctx) |> result.try(data))
      use a <- result.try(int.parse(a) |> result.replace_error("a"))
      use b <- result.try(int.parse(b) |> result.replace_error("b"))
      let c = int.to_string(a + b)
      Ok(Node(c, []))
    }
    _, _ -> Error("reduce")
  }
}

pub fn data(x) {
  case decode(x) {
    Data(x) -> Ok(x)
    _ -> Error("data")
  }
}
