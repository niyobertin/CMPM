import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import ExcelJS from "exceljs";
import { dataSource } from "../src/data-source";
import { Student } from "../src/entities";
import { readDate, readStudentWorkbook } from "../src/modules/sponsorship/import";
import { ageOf } from "../src/modules/sponsorship/sponsorship.routes";
import { call, staff, startApi, stopApi, upload } from "./helpers";

/** The Ministry's own register: two blank rows, then headings from column C, a CMPI number column and mixed date styles. */
async function register(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Sheet1");
  sheet.getRow(3).values = [undefined, undefined, "CMPI NO", "NAMES", "DOB", "GENDER", "FATHER NAME", "MOTHER NAME", "SIBLINGS", "FAMILY INFORMATION", "SCHOOL GRADE", "FAVORITE SUBJECT", "FAVORITE COLOUR", "FAVORITE FOOD", "FAVORITE GAME", "DREAM"];
  sheet.getRow(4).values = [undefined, undefined, 1, "MURENGEZI CHARPATIER", new Date(Date.UTC(2012, 0, 10)), "M", "URIMUBENSHI NICOLAS", "NYIRAKIMONYO CHRISTINE ", 5, "Both parents died, they stay alone "];
  sheet.getRow(5).values = [undefined, undefined, 4, "ISHIMWE ELINA(father died)", "23/07/2010", "F", "HAGUZIYAREMYE VENUSTE", "MUKAMUKARAGE JEANETTE", 3, "Only Mum takes care of the family", "P6", "KINYARWANDA", "BLUE", "RICE", "FOOTBALL", "NURSE"];
  sheet.getRow(6).values = [undefined, undefined, 5, "BAD DATE CHILD", "sometime in 2015", "F"];
  sheet.getRow(8).values = [undefined, undefined, 7, "YEAR ONLY CHILD", 2011, "F"];
  sheet.getRow(7).values = [undefined, undefined, 6, "", "", "", "", "", "", ""]; // a blank row is skipped
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

describe("importing children from a register", () => {
  before(startApi);
  after(stopApi);

  test("reads the Ministry's register by its headings and ignores the CMPI number", async () => {
    const { students, errors, warnings } = await readStudentWorkbook(await register());
    assert.equal(errors.length, 0);
    assert.equal(students.length, 4);
    const [first, second, third] = students.map((s) => s.input);
    assert.equal(first.fullName, "Murengezi Charpatier"); // ALL CAPS tidied
    assert.equal(first.dateOfBirth, "2012-01-10");
    assert.equal(first.birthYear, 2012);
    assert.equal(first.gender, "M");
    assert.equal(first.motherName, "Nyirakimonyo Christine"); // trailing space gone
    assert.equal(first.siblings, 5);
    assert.equal(first.familyInfo, "Both parents died, they stay alone");
    assert.equal(first.favoriteFood, ""); // a blank favourite stays blank
    assert.equal(second.fullName, "Ishimwe Elina"); // the bracketed note is not part of the name
    assert.equal(second.dateOfBirth, "2010-07-23"); // day/month/year text
    assert.deepEqual([second.className, second.favoriteSubject, second.favoriteColour, second.favoriteFood, second.favoriteGame, second.dream], ["P6", "Kinyarwanda", "Blue", "Rice", "Football", "Nurse"]);
    assert.equal(third.dateOfBirth, null);
    assert.deepEqual([students[3].input.dateOfBirth, students[3].input.birthYear], [null, 2011]); // a year alone is a birth year
    assert.deepEqual(warnings.map((w) => w.row), [6]); // the unreadable date is reported, the child still imported
  });

  test("understands each date style and rejects impossible dates", () => {
    assert.equal(readDate(new Date(Date.UTC(2019, 2, 16))), "2019-03-16");
    assert.equal(readDate("16/03/2019"), "2019-03-16");
    assert.equal(readDate("2019-03-16"), "2019-03-16");
    assert.equal(readDate(43_466), "2019-01-01"); // an Excel serial number
    assert.equal(readDate("31/02/2019"), null);
    assert.equal(readDate("not a date"), null);
  });

  test("a sheet without a Names column is refused with a clear message", async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet("x").addRow(["Colour", "Food"]);
    const { students, errors } = await readStudentWorkbook(Buffer.from(await workbook.xlsx.writeBuffer()));
    assert.equal(students.length, 0);
    assert.match(errors[0].message, /Names/);
  });

  test("age comes from the exact birth date", () => {
    const today = new Date(2026, 11, 14); // 14 December 2026
    assert.equal(ageOf({ dateOfBirth: "2012-12-14", birthYear: 2012 }, today), 14); // birthday today
    assert.equal(ageOf({ dateOfBirth: "2012-12-15", birthYear: 2012 }, today), 13); // tomorrow
    assert.equal(ageOf({ dateOfBirth: null, birthYear: 2012 }, today), 14);
    assert.equal(ageOf({ dateOfBirth: null, birthYear: null }, today), null);
  });

  test("the import creates children with their own codes and keeps family details staff-only", async () => {
    const token = await staff("editor", "importer@test.local");
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(await register())]), "register.xlsx");
    form.set("monthlyAmountUsd", "35");
    const result = await upload("/admin/students/import", form, token);
    assert.equal(result.status, 201, JSON.stringify(result.body));
    assert.equal(result.body.created, 4);
    assert.equal(result.body.warnings.length, 1);

    const children = await dataSource.getRepository(Student).find({ where: { fullName: "Ishimwe Elina" } });
    assert.equal(children.length, 1);
    const child = children[0];
    assert.equal(child.goalMinor, 3500);
    assert.equal(child.published, false); // nothing goes public until a guardian consents
    assert.match(child.code, /^[a-z0-9]{10}$/);

    // Publish with consent, then check what the public can see.
    await call(`/admin/students/${child.id}`, { method: "PUT", token, body: { fullName: child.fullName, monthlyAmountUsd: 35, consent: true, published: true, dateOfBirth: "2010-07-23", fatherName: "Secret Father", familyInfo: "private", favoriteSubject: "Kinyarwanda", dream: "Nurse" } });
    const publicPage = await call(`/students/${child.code}`);
    assert.equal(publicPage.status, 200);
    assert.equal(publicPage.body.fullName, "Ishimwe Elina");
    assert.equal(publicPage.body.favoriteSubject, "Kinyarwanda");
    assert.equal(publicPage.body.dream, "Nurse");
    const exposed = JSON.stringify(publicPage.body);
    for (const secret of ["Secret Father", "private", "2010-07-23", "fatherName", "motherName", "siblings", "familyInfo", "dateOfBirth"]) assert.ok(!exposed.includes(secret), `public page leaked ${secret}`);
  });

  test("an import without any monthly amount reports the row instead of failing", async () => {
    const token = await staff("editor", "importer2@test.local");
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(await register())]), "register.xlsx");
    const result = await upload("/admin/students/import", form, token);
    assert.equal(result.status, 201);
    assert.equal(result.body.created, 0);
    assert.equal(result.body.errors.length, 4);
  });

  test("preview shows the rows without saving, and commit saves the edited ones", async () => {
    const token = await staff("editor", "previewer@test.local");
    const before = await dataSource.getRepository(Student).count();
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(await register())]), "register.xlsx");
    form.set("monthlyAmountUsd", "30");
    const preview = await upload("/admin/students/import/preview", form, token);
    assert.equal(preview.status, 200);
    assert.equal(preview.body.children.length, 4);
    assert.equal(preview.body.children[1].fullName, "Ishimwe Elina");
    assert.equal(preview.body.children[1].monthlyAmountUsd, 30);
    assert.equal(await dataSource.getRepository(Student).count(), before); // nothing stored yet

    // Staff correct one name, drop one child and break another, then save.
    const [first, second, , fourth] = preview.body.children;
    // The first asks to be published without consent (must stay hidden), the second has consent and is published.
    const edited = [{ ...first, fullName: "Corrected Name", published: true, consent: false }, { ...second, consent: true, published: true }, { ...fourth, fullName: "x" }];
    const saved = await call("/admin/students/import/commit", { method: "POST", token, body: { children: edited } });
    assert.equal(saved.status, 201, JSON.stringify(saved.body));
    assert.deepEqual(saved.body.created.map((c: { fullName: string }) => c.fullName), ["Corrected Name", "Ishimwe Elina"]);
    assert.equal(saved.body.errors.length, 1); // the one-letter name is refused, the others still saved
    assert.deepEqual(saved.body.created.map((c: { published: boolean }) => c.published), [false, true]);
    const publicNames = (await call("/students")).body.map((c: { fullName: string }) => c.fullName);
    assert.ok(publicNames.includes("Ishimwe Elina")); // consent + published: on the Sponsor page
    assert.ok(!publicNames.includes("Corrected Name")); // published without consent: not shown
    assert.equal(await dataSource.getRepository(Student).count(), before + 2);
    assert.equal((await call("/admin/students/import/commit", { method: "POST", token, body: { children: [] } })).status, 400);
  });
});
