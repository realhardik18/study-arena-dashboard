'use client'
import TabbedTables from "./components/Tables";

export default function Home() {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6 text-center">The Study Arena Dashboard</h1>
      <TabbedTables/>
    </div>
  );
}
