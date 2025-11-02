import base
import gleam/dict
import gleam/list
import gleam/pair
import gleam/result
import run.{Do, DoR, Id, If, Pair, Text, Try, Unknown, With}

fn def(tag, kids) {
  let node = base.Node(tag, kids |> list.map(pair.first))
  #(base.hash(node), node)
}

fn el(el) {
  let node = case el {
    Text(x) -> {
      let x = x |> pair.first
      Text(x) |> run.encode
    }
    Do(f, args) -> {
      let f = f |> pair.first
      let args = args |> list.map(pair.first)
      Do(f, args) |> run.encode
    }
    DoR(arg, f, args) -> {
      let arg = arg |> pair.first
      let f = f |> pair.first
      let args = args |> list.map(pair.first)
      DoR(arg, f, args) |> run.encode
    }
    With(ids, continue) -> {
      let ids = ids |> list.map(pair.first)
      let continue = continue |> pair.first
      With(ids, continue) |> run.encode
    }
    Pair(a, b) -> {
      let a = a |> pair.first
      let b = b |> pair.first
      Pair(a, b) |> run.encode
    }
    If(cases) -> {
      let cases = cases |> list.map(pair.first)
      If(cases) |> run.encode
    }
    Try(id, cases, continue) -> {
      let id = id |> pair.first
      let cases = cases |> list.map(pair.first)
      let continue = continue |> pair.first
      Try(id, cases, continue) |> run.encode
    }
    Id(id) -> Id(id) |> run.encode
    Unknown(tag, kids) -> {
      let kids = kids |> list.map(pair.first)
      base.Node(tag, kids)
    }
  }
  #(base.hash(node), node)
}

pub fn new(final, terms, names) {
  let names = names |> list.map(pair.map_first(_, pair.first))
  let base = base.Base(dict.from_list(terms), dict.from_list(names))
  #(base, final)
}

fn default_base() {
  let zero = Id("0") |> el
  let one = Id("1") |> el
  let x = Id("x") |> el
  let tag = Id("tag") |> el
  let wrap = Pair(tag, x) |> el
  let abstract_x = With([x], wrap) |> el
  let abstract_tag = With([tag], abstract_x) |> el
  let terms = [zero, one, x, tag, wrap, abstract_x, abstract_tag]
  let names = [#(zero, "no"), #(one, "ok"), #(abstract_tag, "#")]
  new(abstract_tag, terms, names)
}

pub fn add_run() {
  let add = Id("+") |> el
  let a = Id("21") |> el
  let b = Id("37") |> el
  let res = DoR(a, add, [b]) |> el
  let terms = [add, a, b, res]
  new(res, terms, [])
}

pub fn not_old() {
  let ok = Id("ok") |> el
  let no = Id("no") |> el
  let case_ok = Do(ok, [no]) |> el
  let case_no = Do(no, [ok]) |> el
  let match = If([case_ok, case_no]) |> el
  let terms = [ok, no, case_ok, case_no, match]
  new(match, terms, [])
}

pub fn not() {
  let #(default_base, tag) = default_base()
  let no = Id("no") |> el
  let ok = Id("ok") |> el
  let tagno = Do(tag, [no]) |> el
  let tagok = Do(tag, [ok]) |> el
  // let zerox = Pair(no, x) |> el
  // let onex = Pair(ok, x) |> el
  // let zerof = With([x], zerox) |> el
  // let onef = With([x], onex) |> el
  let case_ok = Pair(ok, tagno) |> el
  let case_no = Pair(no, tagok) |> el
  let match = If([case_ok, case_no]) |> el
  let terms = [no, ok, tagno, tagok, case_ok, case_no, match]
  let #(base, _) = new(match, terms, [])
  let base = base |> base.migrate(default_base)
  #(base, match)
}

pub fn not_run() {
  let #(not_base, not) = not()
  let #(default_base, tag) = default_base()
  let ok = Id("ok") |> el
  let magic = Id("69") |> el
  let tagok = Do(tag, [ok]) |> el
  let value = DoR(magic, tagok, []) |> el
  let res = DoR(value, not, []) |> el
  let terms = [ok, tagok, magic, value, res]
  let #(run_base, run) = new(res, terms, [])
  let base = run_base |> base.migrate(not_base) |> base.migrate(default_base)
  #(base, run)
}

pub fn one_church() {
  let f = Id("f") |> el
  let x = Id("x") |> el
  let fx = Do(f, [x]) |> el
  let with_x = With([x], fx) |> el
  let final = With([f], with_x) |> el
  let terms = [f, x, fx, with_x, final]
  let names = [#(final, "1")]
  new(final, terms, names)
}

pub fn add_church() {
  let n = Id("n") |> el
  let m = Id("m") |> el
  let f = Id("f") |> el
  let x = Id("x") |> el
  let nf = Do(n, [f]) |> el
  let nfx = DoR(x, nf, []) |> el
  let mf = Do(m, [f]) |> el
  let mfnfx = DoR(nfx, mf, []) |> el
  let with_x = With([x], mfnfx) |> el
  let with_f = With([f], with_x) |> el
  let add = With([m, n], with_f) |> el
  let params = [n, m, f, x]
  let terms = [nf, nfx, mf, mfnfx, with_x, with_f, add] |> list.append(params)
  let name = #(add, "+")
  new(add, terms, [name])
}

pub fn add_church_run() {
  let #(one_base, one) = one_church()
  let #(add_base, add) = add_church()
  let final = DoR(one, add, [one]) |> el
  let terms = [final]
  let names = []
  let #(run_base, run) = new(final, terms, names)
  let base = run_base |> base.migrate(add_base) |> base.migrate(one_base)
  #(base, run)
}
// pub fn select_op() {
//   let zero = Id("0") |> el
//   let one = Id("1") |> el
//   let blank = Id("_") |> el
//   let add = Id("+") |> el
//   let mul = Id("*") |> el
//   let defer_add = With([blank], add) |> el
//   let defer_mul = With([blank], mul) |> el
//   let case0 = Pair(zero, defer_add) |> el
//   let case1 = Pair(one, defer_mul) |> el
//   let final = If([case0, case1]) |> el
//   let terms = [
//     zero,
//     one,
//     blank,
//     add,
//     mul,
//     defer_add,
//     defer_mul,
//     case0,
//     case1,
//     final,
//   ]
//   let names = [#(final, "select_operator")]
//   new(final, terms, names)
// }

// pub fn select_op_run() {
//   let #(select_op_base, select_op) = select_op()
//   let nil = Id(".") |> el
//   let zero = Id("0") |> el
//   let one = Id("1") |> el
//   let a = Id("21") |> el
//   let b = Id("37") |> el
//   let value = Pair(one, nil) |> el
//   let op = Do(select_op, [value]) |> el
//   let final = Do(op, [a, b]) |> el
//   let terms = [nil, one, a, b, value, op, final]
//   let #(run_base, run) = new(final, terms, [])
//   let base = run_base |> base.migrate(select_op_base)
//   #(base, run)
// }
// pub fn id() {
//   let x = Id("x") |> el
//   let id_x = Text("x") |> el
//   let id = With([id_x], x) |> el
//   let terms = [x, id_x, id]
//   let name = #(id, "id")
//   new(id, terms, [name])
// }
