import { Link } from "@tanstack/react-router";

export function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-5xl">That page is not part of RelayPass.</h1>
        <p className="mt-3 text-secondary">The address does not match a membership, application, or document.</p>
        <Link to="/" className="mt-6 inline-flex h-11 items-center rounded-md bg-porcelain px-4 text-sm font-medium text-obsidian">
          Back home
        </Link>
      </div>
    </main>
  );
}
