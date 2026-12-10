import { Brand } from "./brand";
import { Suspense } from "react";
import { NavLinks } from "./nav-links";
import { SidebarUser } from "./sidebar-user";

export function Sidebar() {
  return (
    <aside className="border-line bg-surface sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r lg:flex">
      <div className="px-6 pt-6 pb-5">
        <Brand />
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        <Suspense>
          <NavLinks />
        </Suspense>
      </div>
      <div className="border-line border-t p-3">
        <SidebarUser />
      </div>
    </aside>
  );
}
