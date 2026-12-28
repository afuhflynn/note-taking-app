"use client";

import { useEffect, useState } from "react";
import type React from "react";
import { useTheme } from "next-themes";
import { useForm, FormProvider } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUserData } from "@/hooks";
import { useAppStore } from "@/store/app.store";
import { Moon, Sun, RotateCcw, Type, Lock, Trash2, Save } from "lucide-react";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(20, "New password must not exceed 20 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function SettingsPage() {
  const { setTheme } = useTheme();
  const { setPrefersTheme } = useAppStore();
  const { user, isPending, refetch } = useUserData();

  const [mounted, setMounted] = useState(false);
  const [themeSetting, setThemeSetting] = useState<"system" | "light" | "dark">("system");
  const [fontSetting, setFontSetting] = useState<"SANS_SERIF" | "SERIF" | "MONO_SPACE">("SANS_SERIF");
  const [isSaving, setIsSaving] = useState(false);

  const [showThemeDialog, setShowThemeDialog] = useState(false);
  const [showFontDialog, setShowFontDialog] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/user/settings", { method: "GET", credentials: "include" });
        if (!res.ok) return;
        const data = await res.json();
        const prefTheme = (data.userSetting?.prefersTheme || "SYSTEM") as string;
        const prefFont = (data.userSetting?.prefersFont || "SANS_SERIF") as "SANS_SERIF" | "SERIF" | "MONO_SPACE";
        const mappedTheme = prefTheme === "SYSTEM" ? "system" : (prefTheme.toLowerCase() as "light" | "dark");
        setThemeSetting(mappedTheme);
        setFontSetting(prefFont);
        setTheme(mappedTheme);
        setPrefersTheme(mappedTheme);
        const fontMap: Record<string, string> = {
          SANS_SERIF: "Inter_18pt-Medium",
          SERIF: "NotoSerif-Medium, serif",
          MONO_SPACE: "SourceCodePro-Medium, monospace",
        };
        document.documentElement.style.setProperty("--font-family-base", fontMap[prefFont] || fontMap.SANS_SERIF);
      } catch (err) {
        console.error("Failed to fetch settings:", err);
      }
    };
    if (mounted) fetchSettings();
  }, [mounted, setTheme, setPrefersTheme]);

  const handleThemeChange = async (value: "system" | "light" | "dark") => {
    setThemeSetting(value);
    setTheme(value);
    setPrefersTheme(value);
    try {
      const res = await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ prefersTheme: value === "system" ? "SYSTEM" : value.toUpperCase() }),
      });
      if (!res.ok) toast.error("Failed to save theme preference");
      else toast.success("Theme updated");
    } catch {
      toast.error("Failed to save theme preference");
    }
  };

  const handleFontChange = async (value: "SANS_SERIF" | "SERIF" | "MONO_SPACE") => {
    setFontSetting(value);
    const fontMap: Record<string, string> = {
      SANS_SERIF: "Inter_18pt-Medium",
      SERIF: "NotoSerif-Medium, serif",
      MONO_SPACE: "SourceCodePro-Medium, monospace",
    };
    document.documentElement.style.setProperty("--font-family-base", fontMap[value]);
    try {
      const res = await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ prefersFont: value }),
      });
      if (!res.ok) toast.error("Failed to save font preference");
      else toast.success("Font updated");
    } catch {
      toast.error("Failed to save font preference");
    }
  };

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: { name: user?.name || "", email: user?.email || "" },
  });

  const onProfileSubmit = async (data: z.infer<typeof profileSchema>) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) toast.error(result.error || "Failed to update profile");
      else {
        toast.success("Profile updated successfully");
        await refetch();
        setShowProfileDialog(false);
      }
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onPasswordSubmit = async (data: z.infer<typeof passwordSchema>) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/user/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword: data.currentPassword, newPassword: data.newPassword }),
      });
      const result = await res.json();
      if (!res.ok) toast.error(result.error || "Failed to change password");
      else {
        toast.success("Password changed successfully");
        setShowPasswordDialog(false);
        passwordForm.reset();
      }
    } catch {
      toast.error("Failed to change password");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/user/delete-account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: user?.email || "", id: user?.id || "" }),
      });
      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || "Failed to delete account");
        setIsSaving(false);
        return;
      }
      toast.success("Account deleted successfully");
      setTimeout(() => { window.location.href = "/sign-in"; }, 1500);
    } catch {
      toast.error("Failed to delete account");
      setIsSaving(false);
    }
  };

  if (isPending || !mounted || !user) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-8 w-24 rounded-full bg-muted" />
          <div className="h-4 w-16 rounded-full bg-muted" />
        </div>
      </div>
    );
  }

  const themeOptions: Array<{ value: "system" | "light" | "dark"; label: string; icon: React.ReactNode }> = [
    { value: "system", label: "System", icon: <RotateCcw className="h-4 w-4" /> },
    { value: "light", label: "Light", icon: <Sun className="h-4 w-4" /> },
    { value: "dark", label: "Dark", icon: <Moon className="h-4 w-4" /> },
  ];

  const fontOptions: Array<{ value: "SANS_SERIF" | "SERIF" | "MONO_SPACE"; label: string }> = [
    { value: "SANS_SERIF", label: "Inter (Sans Serif)" },
    { value: "SERIF", label: "Noto Serif (Serif)" },
    { value: "MONO_SPACE", label: "Source Code Pro (Monospace)" },
  ];

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account preferences and security</p>
      </div>

      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Appearance</CardTitle>
          <CardDescription>Theme and font preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted"><Sun className="h-5 w-5" /></div>
              <div>
                <p className="text-sm font-medium">Theme</p>
                <p className="text-xs text-muted-foreground">Choose how the app appears</p>
              </div>
            </div>
            <Button onClick={() => setShowThemeDialog(true)} className="text-xs px-3 py-1.5">Change</Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted"><Type className="h-5 w-5" /></div>
              <div>
                <p className="text-sm font-medium">Font</p>
                <p className="text-xs text-muted-foreground">Editor and UI typeface</p>
              </div>
            </div>
            <Button onClick={() => setShowFontDialog(true)} className="text-xs px-3 py-1.5">Change</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Profile</CardTitle>
          <CardDescription>Your name and email address</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" defaultValue={user?.name || ""} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" type="email" defaultValue={user?.email || ""} disabled className="bg-muted/50" />
            </div>
          </div>
          <Button onClick={() => { profileForm.reset({ name: user.name, email: user.email }); setShowProfileDialog(true); }} className="text-xs px-3 py-1.5">
            <Save className="h-4 w-4 mr-2" /> Edit Profile
          </Button>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Security</CardTitle>
          <CardDescription>Password and account protection</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted"><Lock className="h-5 w-5" /></div>
              <div>
                <p className="text-sm font-medium">Password</p>
                <p className="text-xs text-muted-foreground">Change your account password</p>
              </div>
            </div>
            <Button onClick={() => setShowPasswordDialog(true)} className="text-xs px-3 py-1.5">Change</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-destructive/50 bg-destructive/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-destructive">Danger Zone</CardTitle>
          <CardDescription className="text-destructive/60">Permanent account actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/20"><Trash2 className="h-5 w-5 text-destructive" /></div>
              <div>
                <p className="text-sm font-medium text-destructive">Delete Account</p>
                <p className="text-xs text-destructive/60">Permanently delete your account and all data</p>
              </div>
            </div>
            <Button variant="destructive" onClick={() => setShowDeleteDialog(true)} className="text-xs px-3 py-1.5">Delete Account</Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showThemeDialog} onOpenChange={setShowThemeDialog}>
        <DialogContent className="sm:max-w-[320px]">
          <DialogHeader>
            <DialogTitle>Theme</DialogTitle>
            <DialogDescription>Choose how the app appears on your device</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 p-4">
            {themeOptions.map((option) => (
              <Button key={option.value} onClick={() => handleThemeChange(option.value)} variant={themeSetting === option.value ? "default" : "outline"} className="w-full flex items-center justify-between gap-2">
                <span>{option.label}</span>
                {themeSetting === option.value ? option.icon : null}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showFontDialog} onOpenChange={setShowFontDialog}>
        <DialogContent className="sm:max-w-[320px]">
          <DialogHeader>
            <DialogTitle>Font</DialogTitle>
            <DialogDescription>Choose the editor and UI typeface</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 p-4">
            {fontOptions.map((option) => (
              <Button key={option.value} onClick={() => handleFontChange(option.value)} variant={fontSetting === option.value ? "default" : "outline"} className="w-full flex items-center justify-between gap-2">
                <span>{option.label}</span>
                {fontSetting === option.value ? <span className="text-xs">Selected</span> : null}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update your name and email address</DialogDescription>
          </DialogHeader>
          <FormProvider {...profileForm}>
            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4 p-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input {...profileForm.register("name")} />
                {profileForm.formState.errors.name ? <p className="text-sm text-destructive">{profileForm.formState.errors.name.message}</p> : null}
              </div>
              <div className="space-y-2">
                <Label>Email Address</Label>
                <Input type="email" {...profileForm.register("email")} />
                {profileForm.formState.errors.email ? <p className="text-sm text-destructive">{profileForm.formState.errors.email.message}</p> : null}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowProfileDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={isSaving}>{isSaving ? "Saving..." : "Save Changes"}</Button>
              </DialogFooter>
            </form>
          </FormProvider>
        </DialogContent>
      </Dialog>

      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>Update your account password</DialogDescription>
          </DialogHeader>
          <FormProvider {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4 p-4">
              <div className="space-y-2">
                <Label>Current Password</Label>
                <Input type="password" {...passwordForm.register("currentPassword")} />
                {passwordForm.formState.errors.currentPassword ? <p className="text-sm text-destructive">{passwordForm.formState.errors.currentPassword.message}</p> : null}
              </div>
              <div className="space-y-2">
                <Label>New Password</Label>
                <Input type="password" {...passwordForm.register("newPassword")} />
                {passwordForm.formState.errors.newPassword ? <p className="text-sm text-destructive">{passwordForm.formState.errors.newPassword.message}</p> : null}
              </div>
              <div className="space-y-2">
                <Label>Confirm New Password</Label>
                <Input type="password" {...passwordForm.register("confirmPassword")} />
                {passwordForm.formState.errors.confirmPassword ? <p className="text-sm text-destructive">{passwordForm.formState.errors.confirmPassword.message}</p> : null}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowPasswordDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={isSaving}>{isSaving ? "Saving..." : "Change Password"}</Button>
              </DialogFooter>
            </form>
          </FormProvider>
        </DialogContent>
      </Dialog>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Account</DialogTitle>
            <DialogDescription>This action is irreversible. All your notes, tags, and data will be permanently deleted.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button type="button" variant="destructive" onClick={handleDeleteAccount} disabled={isSaving}>{isSaving ? "Deleting..." : "Delete Account"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
