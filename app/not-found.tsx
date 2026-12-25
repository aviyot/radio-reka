import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center text-slate-900">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
        <p className="text-sm font-semibold text-sky-600">404</p>
        <h1 className="mt-2 text-2xl font-bold">הדף לא נמצא</h1>
        <p className="mt-2 text-sm text-slate-600">
          העמוד שחיפשת אינו קיים או שהועבר לכתובת אחרת.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-2xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
        >
          חזרה לדף הבית
        </Link>
      </div>
    </main>
  );
}
