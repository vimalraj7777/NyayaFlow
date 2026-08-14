"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Keyboard,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  LifeBuoy,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth-context";
import { openAssistant } from "@/lib/download";
import { initials } from "@/lib/utils";

export function ProfileMenu() {
  const { session, signOut } = useAuth();
  const router = useRouter();
  const user = session?.user;

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="rounded-full p-0" aria-label="Profile menu">
          <Avatar className="h-8 w-8 ring-2 ring-border ring-offset-2 ring-offset-background">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback>{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.title}</p>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push("/profile")}>
            <UserIcon className="h-4 w-4" /> Profile
            <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/profile/security")}>
            <ShieldCheck className="h-4 w-4" /> Security & 2FA
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/profile/preferences")}>
            <Settings className="h-4 w-4" /> Preferences
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/profile/subscription")}>
            <CreditCard className="h-4 w-4" /> Billing
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push("/help")}>
            <LifeBuoy className="h-4 w-4" /> Help Centre
          </DropdownMenuItem>
          <DropdownMenuItem onClick={openAssistant}>
            <Sparkles className="h-4 w-4" /> AI Assistant
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push("/help#shortcuts")}>
            <Keyboard className="h-4 w-4" /> Keyboard shortcuts
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => {
            signOut();
            router.push("/auth/login");
          }}
        >
          <LogOut className="h-4 w-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
