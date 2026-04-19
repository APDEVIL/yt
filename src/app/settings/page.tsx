"use client";

import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useUploadThing } from "@/lib/uploadthing";
import { api } from "@/trpc/react";
import { useSession } from "@/hooks/use-session";
import { useRequireAuth } from "@/hooks/use-session";
import { Camera, Loader2, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { session, isPending: sessionLoading } = useRequireAuth();
  const { data: profile, isLoading: profileLoading } = api.user.me.useQuery(
    undefined,
    { enabled: !!session },
  );

  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName ?? "");
      setHandle(profile.handle ?? "");
      setBio(profile.bio ?? "");
      setAvatarUrl(profile.avatarUrl ?? null);
    }
  }, [profile]);

  const utils = api.useUtils();

  const update = api.user.update.useMutation({
    onSuccess: () => {
      toast.success("Profile updated");
      setDirty(false);
      void utils.user.me.invalidate();
    },
    onError: (e) => {
      if (e.message.includes("taken")) {
        toast.error("That handle is already taken");
      } else {
        toast.error(`Update failed: ${e.message}`);
      }
    },
  });

  const { startUpload, isUploading } = useUploadThing("avatarUploader", {
    onClientUploadComplete: (res) => {
      const url = res?.[0]?.url;
      if (url) {
        setAvatarUrl(url);
        setDirty(true);
        toast.success("Avatar uploaded — save to apply");
      }
    },
    onUploadError: (e) => {
      toast.error(`Upload failed: ${e.message}`);
    },
  });

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await startUpload([file]);
  };

  const handleSave = () => {
    if (!handle.trim()) {
      toast.error("Handle cannot be empty");
      return;
    }
    update.mutate({
      displayName: displayName.trim() || undefined,
      handle: handle.trim(),
      bio: bio.trim() || undefined,
      avatarUrl: avatarUrl ?? undefined,
    });
  };

  if (sessionLoading || profileLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage your profile and preferences
        </p>
      </div>

      <Separator />

      {/* Profile section */}
      <section className="space-y-6">
        <h2 className="text-base font-semibold">Profile</h2>

        {/* Avatar */}
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            <UserAvatar
              src={avatarUrl}
              name={displayName || session?.user.name}
              size="xl"
            />
            {isUploading && (
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                <Loader2 className="h-5 w-5 animate-spin text-white" />
              </div>
            )}
            <button
              onClick={() => avatarInputRef.current?.click()}
              disabled={isUploading}
              className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-md"
              aria-label="Change avatar"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleAvatarChange(e)}
            />
          </div>
          <div>
            <p className="text-sm font-medium">Profile photo</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              JPG, PNG, WebP · Max 2 MB
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => avatarInputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? "Uploading..." : "Change photo"}
            </Button>
          </div>
        </div>

        {/* Display name */}
        <div className="space-y-2">
          <Label htmlFor="displayName">Display name</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setDirty(true);
            }}
            placeholder="Your name"
            maxLength={128}
          />
        </div>

        {/* Handle */}
        <div className="space-y-2">
          <Label htmlFor="handle">Handle</Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground select-none">
              @
            </span>
            <Input
              id="handle"
              value={handle}
              onChange={(e) => {
                setHandle(
                  e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""),
                );
                setDirty(true);
              }}
              placeholder="your_handle"
              className="pl-7"
              maxLength={64}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Lowercase letters, numbers, and underscores only
          </p>
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
              setDirty(true);
            }}
            placeholder="Tell viewers about yourself"
            rows={4}
            maxLength={1000}
            className="resize-none"
          />
          <p className="text-right text-xs text-muted-foreground">
            {bio.length}/1000
          </p>
        </div>

        {/* Save button */}
        <Button
          onClick={handleSave}
          disabled={update.isPending || !dirty}
          className="gap-2"
        >
          {update.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save changes
        </Button>
      </section>

      <Separator />

      {/* Appearance section */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">Appearance</h2>
        <div className="flex items-center justify-between rounded-xl border p-4">
          <div>
            <p className="text-sm font-medium">Theme</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Choose light, dark, or follow your system
            </p>
          </div>
          <ThemeToggle />
        </div>
      </section>

      <Separator />

      {/* Account section */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">Account</h2>
        <div className="rounded-xl border p-4 space-y-1">
          <p className="text-sm font-medium">Email</p>
          <p className="text-sm text-muted-foreground">
            {session?.user.email}
          </p>
        </div>
      </section>
    </div>
  );
}