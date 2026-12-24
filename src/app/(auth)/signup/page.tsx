import { RegisterForm } from "@/features/auth/components/register-form";
import { enabledSocialProviders } from "@/lib/auth";
import { requireUnauth } from "@/lib/auth-utils";

const Page = async () => {
  await requireUnauth();
  return <RegisterForm socialProviders={enabledSocialProviders} />;
};
export default Page;
