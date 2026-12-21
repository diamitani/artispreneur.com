/**
 * Local fixture destination for automation contract tests and dry runs.
 * This is a mock form with the same accessible labels the adapters target.
 * It submits nowhere and collects nothing.
 */
export default function FixtureDestinationPage() {
  const fields = ["First name", "Last name", "Legal first name", "Legal last name", "Email", "Phone", "Address", "City", "State", "ZIP", "Country", "Citizenship", "Pseudonym", "Publisher name", "Date of birth"];
  return (
    <main style={{ padding: 40, fontFamily: "system-ui", maxWidth: 640, margin: "0 auto" }}>
      <h1>Fixture destination</h1>
      <p>Test form only. Nothing here is filed, submitted or stored.</p>
      <form>
        {fields.map((f) => (
          <p key={f}><label>{f}<br /><input name={f} autoComplete="off" /></label></p>
        ))}
        <button type="button">Submit</button>
      </form>
    </main>
  );
}
