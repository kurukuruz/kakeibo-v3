export interface ICsvEntryRow {
  selected: boolean;
  date: string;
  categoryId: string;
  detail: string;
  amount: number;
}

const parseCsvRecords = (source: string): string[][] => {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let inQuotes = false;
  let quoteClosed = false;

  const pushField = () => {
    record.push(field);
    field = '';
    quoteClosed = false;
  };
  const pushRecord = () => {
    pushField();
    records.push(record);
    record = [];
  };

  for (let i = 0; i < source.length; i += 1) {
    const character = source[i];

    if (inQuotes) {
      if (character === '"') {
        if (source[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
          quoteClosed = true;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (quoteClosed && character !== ',' && character !== '\r' && character !== '\n') {
      throw new SyntaxError('CSVの引用符が正しくありません。');
    }

    if (character === ',') {
      pushField();
    } else if (character === '\r' || character === '\n') {
      pushRecord();
      if (character === '\r' && source[i + 1] === '\n') i += 1;
    } else if (character === '"') {
      if (field.length > 0) throw new SyntaxError('CSVの引用符が正しくありません。');
      inQuotes = true;
    } else {
      field += character;
    }
  }

  if (inQuotes) throw new SyntaxError('CSVの引用符が正しくありません。');
  if (field.length > 0 || record.length > 0 || quoteClosed) pushRecord();

  return records;
};

const isEmptyRecord = (record: string[]) => record.every((value) => value.trim() === '');

const parseAmount = (value: string, line: number) => {
  const normalized = value.trim();
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(normalized)) {
    throw new SyntaxError(`CSVの${line}行目の金額が数値ではありません。`);
  }

  const amount = Number(normalized.replace(/,/g, ''));
  if (!Number.isFinite(amount)) {
    throw new SyntaxError(`CSVの${line}行目の金額が数値ではありません。`);
  }
  return amount;
};

const parseEntryCsv = (source: string): ICsvEntryRow[] => {
  const records = parseCsvRecords(source.replace(/^\uFEFF/, ''));

  return records
    .slice(1)
    .map((record, index) => ({ record, line: index + 2 }))
    .filter(({ record }) => !isEmptyRecord(record))
    .map(({ record, line }) => {
      if (record.length < 3) {
        throw new SyntaxError(`CSVの${line}行目に必要なカラムがありません。`);
      }
      return {
        selected: true,
        date: record[0].trim(),
        categoryId: '',
        detail: record[1].trim(),
        amount: parseAmount(record[2], line),
      };
    });
};

export default parseEntryCsv;
