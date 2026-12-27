import { AppHeader } from "@/components/app/app-header";
import { TabBar } from "@/components/app/app-nav";
import { Footer } from "@/components/home/footer";

// Shared frame for the pages behind login. Each page checks the user itself,
// because layouts don't run again when moving between pages.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 md:py-10">
        {children}
      </main>
      <div className="pb-20 md:pb-0">
        <Footer />
      </div>
      <TabBar />
    </>
  );
}
