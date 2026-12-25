"use client";
import {
  ChartColumnIcon,
  CreditCardIcon,
  FolderOpenIcon,
  HistoryIcon,
  KeyIcon,
  LayoutTemplateIcon,
  LogOutIcon,
  StarIcon,
} from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useHasActiveSubscription } from "@/features/subscriptions/hooks/use-subscriptions";
import { authClient } from "@/lib/auth-client";

const menuItems = [
  {
    title: "Main",
    items: [
      { title: "Workflows", url: "/workflows", icon: FolderOpenIcon },
      { title: "Templates", url: "/templates", icon: LayoutTemplateIcon },
      { title: "Executions", url: "/executions", icon: HistoryIcon },
      { title: "Insights", url: "/insights", icon: ChartColumnIcon },
      { title: "Credentials", url: "/credentials", icon: KeyIcon },
    ],
  },
];

export const AppSideBar = ({
  isBillingEnabled,
}: {
  isBillingEnabled: boolean;
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { hasActiveSubscription, isLoading } =
    useHasActiveSubscription(isBillingEnabled);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenuItem>
          <SidebarMenuButton asChild className="gap-x-4 h-10 px-4">
            <Link href="/workflows" prefetch>
              <Image src="/logos/icon.svg" alt="" width={30} height={30} />
              <span className="font-semibold text-lg">AIFY</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarHeader>
      <SidebarContent>
        {menuItems.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      tooltip={item.title}
                      isActive={pathname.startsWith(item.url)}
                      asChild
                      className="relative h-10 gap-x-4 px-4 data-[active=true]:bg-transparent"
                    >
                      <Link href={item.url} prefetch>
                        {pathname.startsWith(item.url) && (
                          <motion.span
                            layoutId="active-page"
                            className="absolute inset-0 rounded-md bg-sidebar-accent"
                            transition={{
                              type: "spring",
                              stiffness: 500,
                              damping: 38,
                            }}
                          />
                        )}
                        <item.icon className="relative w-5 h-5" />
                        <span className="relative">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {isBillingEnabled && !hasActiveSubscription && !isLoading && (
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Upgrade to Pro"
                className="gap-x-4 h-10 px-4"
                onClick={() => authClient.checkout({ slug: "pro" })}
              >
                <StarIcon className="h-4 w-4" />
                <span>Upgrade to Pro</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          {isBillingEnabled && (
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Billing"
                className="gap-x-4 h-10 px-4"
                onClick={() => authClient.customer.portal()}
              >
                <CreditCardIcon className="h-4 w-4" />
                <span>Billing</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <ThemeToggle />
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Log out"
              className="gap-x-4 h-10 px-4"
              onClick={() =>
                authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => {
                      router.push("/login");
                    },
                  },
                })
              }
            >
              <LogOutIcon className="h-4 w-4" />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
