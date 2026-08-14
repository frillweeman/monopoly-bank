// Digits are grouped into thousands with a visual gap (margin) rather than a
// literal comma glyph — a comma character sits low and thin next to the
// boxed odometer digits and reads as a typo rather than a separator.
function groupDigits(digitsStr) {
  const groups = [];
  let remaining = digitsStr;
  while (remaining.length > 3) {
    groups.unshift(remaining.slice(-3));
    remaining = remaining.slice(0, -3);
  }
  groups.unshift(remaining);
  return groups;
}

export default function MoneyDigits({ value, size = "md", infinite = false }) {
  if (infinite) {
    return <span className={`money-digits ${size} infinite`}>∞</span>;
  }

  const negative = value < 0;
  const groups = groupDigits(Math.abs(value).toString());

  return (
    <span className={`money-digits ${size} ${negative ? "negative" : ""}`}>
      <span className="money-sign">{negative ? "−$" : "$"}</span>
      {groups.map((group, gi) => (
        <span className="money-group" key={gi}>
          {group.split("").map((ch, i) => (
            <span key={i} className="money-digit">
              {ch}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
