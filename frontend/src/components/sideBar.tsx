import { ArrowLeft, Layers, LayoutPanelTop, PanelLeftOpen, PanelRightOpen, User } from "lucide-react";

import React, { Dispatch, SetStateAction, useEffect, useState } from 'react';

import { Sidebar as SideBarComponent, SidebarBody, SidebarLink } from "@/components/ui/sidebar";
import Logo from "@/assets/Logo";
import api from "@/lib/api";
import { useLocation, useNavigate } from "react-router";

interface SideBarProps {
    isOpen: boolean;
    setOpen: Dispatch<SetStateAction<boolean>>;
  }

const SideBar: React.FC<SideBarProps> = ({ isOpen, setOpen }) => {

  const [username, setUsername] = useState<string>("");
  const navigate = useNavigate();
  const location = useLocation();
  const isAnalyticsPage = location.pathname.startsWith("/analytics");
  const currentArrayPathMatch = location.pathname.match(/^\/arrays\/\d+$/);
  const currentArrayPath = currentArrayPathMatch?.[0];
  const storedArrayPath = localStorage.getItem("lastArrayPath");
  const arrayDashboardHref = currentArrayPath ?? storedArrayPath ?? "/arrays/1";

  if (currentArrayPath && storedArrayPath !== currentArrayPath) {
    localStorage.setItem("lastArrayPath", currentArrayPath);
  }

  const links = [
    {
      label: "Array Dashboard",
      href: arrayDashboardHref,
      icon: (
        <Layers className="text-neutral h-6 w-6 flex-shrink-0" />
      ),
    },
    {
      label: "All Arrays",
      href: "/arrays",
      icon: (
        <Layers className="text-neutral-700 h-6 w-6 flex-shrink-0" />
      ),
    },
    {
      label: "Analytics",
      href: "/analytics",
      icon: (
        <LayoutPanelTop className="text-neutral-700 h-6 w-6 flex-shrink-0" />
      ),
    },
    {
      label: "Profile",
      href: "/profile",
      icon: (
        <User className="text-neutral-700 h-6 w-6 flex-shrink-0" />
      ),
    },
  ];

  useEffect(() => {
    const fetchUserData = async () => {
      api
        .get("/auth/me")
        .then((response) => setUsername(response.data.username))
        .catch((error) => console.log(error));
    };

    fetchUserData();
  }, [navigate]);

    return (
        <SideBarComponent open={isOpen} setOpen={setOpen}>
        <SidebarBody className="ml-10 bg-gray-100 justify-between gap-10">
          <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
            <div className="flex flex-row">
              <Logo className="w-7 h-7 block"/>
              {isOpen ? <h1 className="inline">SolarEye</h1> : <></>}
            </div>
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="mt-4 inline-flex w-fit items-center gap-2 rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-700 hover:bg-neutral-50"
            >
              {isOpen ? <PanelLeftOpen className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
              {isOpen ? "Collapse" : "Expand"}
            </button>
            <div className="mt-8 flex flex-col gap-2">
              {isAnalyticsPage ? (
                <SidebarLink
                  link={{
                    label: "Return to Array View",
                    href: "/arrays",
                    icon: <ArrowLeft className="text-sky-700 h-6 w-6 flex-shrink-0" />,
                  }}
                />
              ) : null}
              {links.map((link, idx) => (
                <SidebarLink key={idx} link={link} />
              ))}
            </div>
          </div>
          <div>
            <SidebarLink
              link={{
                label: username,
                href: "/profile",
                icon: (
                  <img
                    src="https://aui.atlassian.com/aui/8.8/docs/images/avatar-person.svg"
                    className="h-7 w-7 flex-shrink-0 rounded-full"
                    width={50}
                    height={50}
                    alt="Avatar"
                  />
                ),
              }}
            />
          </div>
        </SidebarBody>
      </SideBarComponent>
    );
}

export {SideBar};