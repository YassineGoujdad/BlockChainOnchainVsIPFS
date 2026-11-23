import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import StorageOptions from "./storage-options";
import StorageUpload from "./storage-upload";

export default function StoragePage() {
  return (
    <div className="min-h-screen bg-[#080e1b]">
      <Sidebar />

      <main className="ml-64 min-h-screen">
        <Header />

        <div className="space-y-8 p-8">
          <section>
            <h1 className="text-2xl font-bold text-white">
              Storage Management
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Upload, retrieve and compare files across three decentralized
              storage architectures.
            </p>
          </section>

          <StorageOptions />
          <StorageUpload />
        </div>
      </main>
    </div>
  );
}