import parseEntryCsv from '../../src/commons/entry-csv-parser';

test('skips the header and parses quoted details and numeric amounts', () => {
  expect(parseEntryCsv('\uFEFFdate,detail,amount\r\n2026-12-01,"coffee, ""large""","1,000"'))
    .toEqual([{
      selected: true,
      date: '2026-12-01',
      categoryId: '',
      detail: 'coffee, "large"',
      amount: 1000,
    }]);
});

test('reports non-numeric amounts with their CSV row number', () => {
  expect(() => parseEntryCsv('date,detail,amount\n2026-12-01,coffee,unknown'))
    .toThrow('CSVの2行目の金額が数値ではありません。');
});

test('rejects unterminated quoted fields', () => {
  expect(() => parseEntryCsv('date,detail,amount\n2026-12-01,"coffee,100'))
    .toThrow('CSVの引用符が正しくありません。');
});
