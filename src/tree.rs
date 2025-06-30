use tui::*;

#[derive(Clone)]
pub struct Tree {
    data: String,
    kids: Vec<Tree>,
}

impl Tree {
    pub fn new(data: &str, kids: Vec<Tree>) -> Tree {
        Tree {
            data: data.to_string(),
            kids,
        }
    }

    pub fn print_else(&self, depth: usize) {
        let colors = [fg(255, 0, 0), fg(0, 255, 0), fg(0, 0, 255)];
        let fg_text = colors[depth % 3].clone();
        let fg_paren = fg(255, 255, 255);
        print!("{fg_paren}(");
        print!("{fg_text}{}", self.data);
        for kid in &self.kids {
            kid.print_else(depth + 1);
        }
        print!("{fg_paren})");
    }

    pub fn print(&self, depth: usize) {
        match self.data.as_str() {
            "let" => self.let_equal(depth),
            "call" => self.call_spaces(depth),
            _ => {
                if self.kids.len() == 0 {
                    self.print_id();
                } else {
                    self.print_else(depth);
                }
            }
        }
    }

    pub fn let_equal(&self, depth: usize) {
        let fg_assign = fg(127, 255, 127);
        if self.kids.len() != 3 {
            panic!()
        }
        self.kids[0].print_id();
        print!("{fg_assign} = ");
        self.kids[1].print(depth + 1);
        print!("{LN}");
        self.kids[2].print(depth);
    }

    pub fn let_colon(&self, depth: usize) {
        let fg_colon = fg(127, 255, 127);
        if self.kids.len() != 3 {
            panic!()
        }
        self.kids[0].print_id();
        print!("{fg_colon}: ");
        self.kids[1].print(depth + 1);
        print!("{LN}");
        self.kids[2].print(depth);
    }

    pub fn call_parens(&self, depth: usize) {
        let fg_paren = fg(127, 127, 255);
        if self.kids.len() == 0 {
            panic!()
        }
        self.kids[0].print_id();
        print!("{fg_paren}(");
        if self.kids.len() >= 1 {
            self.kids[1].print(depth + 1);
        }
        for i in 1..self.kids.len() {
            print!(", ");
            self.kids[i].print(depth + 1);
        }
        print!("{fg_paren})");
    }

    pub fn call_spaces(&self, depth: usize) {
        if self.kids.len() == 0 {
            panic!()
        }
        self.kids[0].print_id();
        for i in 1..self.kids.len() {
            print!(" ");
            self.kids[i].print(depth + 1);
        }
    }

    pub fn print_id(&self) {
        if self.kids.len() != 0 {
            panic!()
        }
        let fg_text = fg(255, 255, 255);
        print!("{fg_text}{}", self.data);
    }
}

pub fn sample() -> Tree {
    let a = Tree::new("a", vec![]);
    let b1 = Tree::new("b1", vec![a.clone()]);
    let b2 = Tree::new("b2", vec![a]);
    let c = Tree::new("c", vec![b1, b2]);
    c
}

pub fn sample2() -> Tree {
    let a = Tree::new("a", vec![]);
    let (r1, b1) = {
        let b1_fn = Tree::new("b1_from", vec![]);
        let b1 = Tree::new("call", vec![b1_fn, a.clone()]);
        let r1 = Tree::new("b1", vec![]);
        (r1, b1)
    };
    let (r2, b2) = {
        let b2_fn = Tree::new("b2_from", vec![]);
        let b2 = Tree::new("call", vec![b2_fn, a.clone()]);
        let r2 = Tree::new("b2", vec![]);
        (r2, b2)
    };
    let cont1 = {
        let cont2 = {
            let c_fn = Tree::new("c_from", vec![]);
            Tree::new("call", vec![c_fn, r1.clone(), r2.clone()])
        };
        let let2 = Tree::new("let", vec![r2.clone(), b2, cont2]);
        let2
    };
    let let1 = Tree::new("let", vec![r1.clone(), b1, cont1]);
    let1
}
