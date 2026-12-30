import { physicalRichHtml } from "./physical-rich-text.js";
import assert from "node:assert/strict";

assert.match(physicalRichHtml("قیمت **۱۲۰ هزار** تومان"), /<strong>۱۲۰ هزار<\/strong>/);
assert.match(
  physicalRichHtml('<a href="/physical">فروشگاه</a>'),
  /<a href="\/physical">فروشگاه<\/a>/,
);
assert.equal(physicalRichHtml('<a href="https://evil.example">x</a>').includes("evil"), false);
assert.match(
  physicalRichHtml('<div class="info-note"><strong>توجه</strong></div>'),
  /class="info-note"/,
);
assert.match(physicalRichHtml('<table><tr><th>ریجن</th><td>ندارد</td></tr></table>'), /<table>/);
assert.equal(physicalRichHtml('<script>alert(1)</script><p>ok</p>').includes("alert"), false);

console.log("physical-rich-text ok");
