import { expect, test } from "vitest";
import {
  buildUploadedAssignmentSummary,
  parseAssignmentFiles,
} from "@/lib/files/parse-assignment-files";
import { draftFromUpload, normalizeDateForInput } from "@/lib/uploaded-project";

async function inspect(...texts: string[]) {
  const files = texts.map((text, index) =>
    new File([text], `brief-${index + 1}.txt`, { type: "text/plain" }),
  );
  const parsed = await parseAssignmentFiles(files);
  const summary = buildUploadedAssignmentSummary(parsed);
  const draft = draftFromUpload({
    intakeMethod: "files",
    fileNames: files.map(file => file.name),
    sources: parsed.sources.map(({ id, fileName, kind, origin, pageCount }) => ({
      id, fileName, kind, origin, pageCount, intakeMethod: "files",
    })),
    skippedFiles: [],
    totalWords: parsed.wordCount,
    summary,
  });
  return { field: summary.dueDate, value: draft.dueDate, parsed };
}

async function expectDate(text: string, raw: string, iso: string) {
  const { field, value } = await inspect(text);
  expect.soft(field.status).toBe("found");
  expect.soft(field.raw).toBe(raw);
  expect.soft(normalizeDateForInput(field.value)).toBe(iso);
  expect.soft(normalizeDateForInput(raw)).toBe(iso);
  expect.soft(value).toBe(iso);
}

async function expectBlank(text: string) {
  const { field, value } = await inspect(text);
  expect.soft(field.value).toBeNull();
  expect.soft(field.status).toBe("missing");
  expect.soft(value).toBe("");
}

async function expectUnconfirmed(raw: string) {
  const { field, value } = await inspect("Due date: " + raw);
  expect.soft(field.status).not.toBe("found");
  expect.soft(normalizeDateForInput(raw)).toBe("");
  expect.soft(value).toBe("");
}

test("D01", async () => {
  await expectDate(
    "Submission opens: 3 March 2027\nDeadline: 19 March 2027",
    "19 March 2027", "2027-03-19",
  );
});

test("D02", async () => {
  await expectBlank("Submission opens on 2027-08-01");
});

test("D03", async () => {
  await expectBlank("Essay deadline: 7 April 2027\nPoster deadline: 29 April 2027");
});

test("D04", async () => {
  await expectDate("Due date: 7 Feb. 2027", "7 Feb. 2027", "2027-02-07");
  await expectDate("Deadline: Oct. 23, 2027", "Oct. 23, 2027", "2027-10-23");
});

test("D05", async () => {
  await expectUnconfirmed("03/04/2027");
});

test("D06", async () => {
  await expectUnconfirmed("2027-02-29");
  await expectUnconfirmed("31 April 2027");
});

test("D07", async () => {
  await expectDate("Deadline: 2028-02-29", "2028-02-29", "2028-02-29");
  await expectDate("Due: 2027/5/9", "2027/5/9", "2027-05-09");
  await expectDate("Due date: August 11th, 2027", "August 11th, 2027", "2027-08-11");
});

test("D08", async () => {
  const raw = "14 September 2027";
  const { field, value, parsed } = await inspect(
    "Module guide\nWelcome to the course.",
    "Final project\nDeadline: " + raw + "\nSubmit an individual report.",
  );
  expect(value).toBe("2027-09-14");
  expect(field.raw).toBe(raw);
  const source = parsed.sources[1];
  const evidence = field.evidence;
  if (!evidence) throw new Error("Missing deadline source evidence");
  expect(evidence.sourceId).toBe(source.id);
  expect(evidence.fileName).toBe("brief-2.txt");
  expect(evidence.startOffset).toBeGreaterThanOrEqual(source.startOffset);
  expect(evidence.endOffset).toBeLessThanOrEqual(source.endOffset);
  expect(evidence.excerpt).toContain(raw);
  expect(parsed.text.slice(evidence.startOffset, evidence.endOffset)).toBe(evidence.excerpt);
});
