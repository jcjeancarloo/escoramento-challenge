export default function Home() {
  return (
    <main className="container">
      <h1>Escoramento Challenge</h1>
      <p>Equipment rental request management system</p>
      <nav>
        <ul>
          <li><a href="/customer/new">Create Request (Customer)</a></li>
          <li><a href="/admin/login">Admin Login</a></li>
        </ul>
      </nav>
    </main>
  );
}
