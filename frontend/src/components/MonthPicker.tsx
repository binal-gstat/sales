interface Props {
  value: string;
  onChange: (month: string) => void;
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const names = [
    '', 'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
    'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
  ];
  return `${names[parseInt(m, 10)]} ${y}`;
}

export default function MonthPicker({ value, onChange }: Props) {
  // Generate last 12 months
  const now = new Date();
  const options: string[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    options.push(ym);
  }

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      {options.map((ym) => (
        <option key={ym} value={ym}>
          {monthLabel(ym)}
        </option>
      ))}
    </select>
  );
}

export { monthLabel };
