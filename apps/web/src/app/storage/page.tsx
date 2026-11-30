import AppShell from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/section-header";
import StorageOptions from "./storage-options";
import StorageUpload from "./storage-upload";

export default function StoragePage() {
  return (
    <AppShell>
      <PageHeader
        title="Storage Management"
        description="Upload, retrieve and compare files across three decentralized storage architectures."
      />

      <StorageOptions />
      <StorageUpload />
    </AppShell>
  );
}
