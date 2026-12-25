import { TemplateGallery } from "@/features/templates/components/template-gallery";
import { requireAuth } from "@/lib/auth-utils";

const Page = async () => {
  await requireAuth();
  return <TemplateGallery />;
};

export default Page;
