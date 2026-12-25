// class.tsはクラス管理専用のファイルです。
// ファイル名はケバブケースで行ってください。例：ExampleClass -> example-class.ts
// 一つのtsファイルに一つのクラスを定義してください。
// 複数のクラスを定義する必要がある場合は、tsファイルを分割してください。
//
// 矢印などの共通描画部品は @bicpema/lib の components/ に用意されています。
// update() と draw(p) を持つ SimComponent を実装するとシミュレーション間で部品を揃えられます。
// 使用例:
//   import { Arrow } from "@bicpema/lib/components/arrow.js";
//   const arrow = new Arrow(0, 0, 100, 0, p.color(255, 0, 0));
//   arrow.draw(p);
// 点線・ラベル付き矢印は関数として提供しています。
//   import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
//   import { drawArrowWithLabel } from "@bicpema/lib/components/arrow.js";
