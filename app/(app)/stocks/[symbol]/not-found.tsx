export default function StockNotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn’t find that stock
      </h1>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">
        Use the search bar to look it up by company name, NSE symbol or BSE
        code.
      </p>
    </div>
  );
}
