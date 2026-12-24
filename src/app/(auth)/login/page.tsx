import { LoginForm } from "@/features/auth/components/login-form";
import { enabledSocialProviders } from "@/lib/auth";
import { requireUnauth } from "@/lib/auth-utils";

const Page = async () => {
  await requireUnauth();
  return <LoginForm socialProviders={enabledSocialProviders} />;
};

export default Page;
