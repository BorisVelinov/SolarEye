"use client";

import {
  Navbar as NavBarComponent,
  NavbarLeft,
  NavbarRight,
} from "@/components/ui/navbar";

import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
} from "@/components/ui/navigation-menu";

import { SignUp, SignIn } from "@/components/authDialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTrigger, SheetContent } from "@/components/ui/sheet";

import { Menu } from "lucide-react";
import React from "react";

import Logo from "@/assets/logo";
import { useAuth } from "@/provider/authProvider";

function Navigation() {
  const {token } = useAuth();

  return (
    <header className="sticky top-0 z-50 -mb-4 px-4 pb-4">
      <div className="fade-bottom absolute left-0 h-24 w-full bg-background/15 backdrop-blur-lg"></div>
      <div className="relative mx-auto max-w-container">
        <NavBarComponent>
          <NavbarLeft>
            <a href="/" className="flex items-center gap-2 text-xl font-bold">
              <Logo className="w-8 h-8" />
              SolarEye
            </a>
            <MenuBar />
          </NavbarLeft>
          <NavbarRight>
            {token === null ? (
              <>
            <SignIn>
              <Button variant="outline">Sign in</Button>
            </SignIn>
            <SignUp>
              <Button variant="default">Sign up</Button>
            </SignUp>
              </>
            ) : (
              <>
              <a href="/arrays">
                <Button variant="default">Dashboard</Button>
              </a>
              </>
            )}
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 md:hidden"
                >
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle navigation menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent className="bg-white" side="right">
                <nav className="grid gap-6 text-lg font-medium">
                  <a href="/" className="flex items-center gap-2 text-xl font-bold">
                    <span>SolarEye</span>
                  </a>
                  <a className="text-muted-foreground hover:text-foreground" href="/arrays">
                    Dashboard
                  </a>
                  <a className="text-muted-foreground hover:text-foreground" href="/analytics">
                    Analytics
                  </a>
                  <a className="text-muted-foreground hover:text-foreground" href="/profile">
                    Profile
                  </a>
                </nav>
              </SheetContent>
            </Sheet>
          </NavbarRight>
        </NavBarComponent>
      </div>
    </header>
  );
}

function MenuBar() {
  return (
    <NavigationMenu className="hidden md:flex">
      <NavigationMenuList>
        <NavigationMenuItem>
          <a href="/arrays" className="px-3 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900">
            Dashboard
          </a>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <a href="/analytics" className="px-3 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900">
            Analytics
          </a>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <a href="/profile" className="px-3 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900">
            Profile
          </a>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

export { Navigation };
