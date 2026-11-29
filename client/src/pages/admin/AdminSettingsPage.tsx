import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { KeyRound, ShieldCheck, UserRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { initials } from "@/lib/utils";

export function AdminSettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [restrictedMessage, setRestrictedMessage] = useState("");
  const [messageError, setMessageError] = useState("");
  const [savingMessage, setSavingMessage] = useState(false);

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ["hub-settings"],
    queryFn: () => api<{ success: true; data: { restrictedResourceMessage: string } }>("/settings"),
  });

  useEffect(() => {
    if (settingsData) setRestrictedMessage(settingsData.data.restrictedResourceMessage);
  }, [settingsData]);

  async function saveRestrictedMessage() {
    const message = restrictedMessage.trim();
    if (message.length < 10 || message.length > 500) {
      setMessageError("Message must be between 10 and 500 characters.");
      return;
    }

    setSavingMessage(true);
    setMessageError("");
    try {
      const response = await api<{ success: true; data: { restrictedResourceMessage: string } }>(
        "/admin/settings/restricted-resources",
        { method: "PATCH", body: { restrictedResourceMessage: message } },
      );
      setRestrictedMessage(response.data.restrictedResourceMessage);
      queryClient.setQueryData(["hub-settings"], {
        success: true,
        data: response.data,
      });
      toast.success("Restricted resource message saved");
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "Could not save this message.";
      setMessageError(message);
      toast.error("Settings update failed", { description: message });
    } finally {
      setSavingMessage(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!currentPassword) next.current = "Please enter your current password";
    if (newPassword.length < 8 || !/[a-z]/.test(newPassword) || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      next.next = "Use 8+ characters with upper/lowercase letters and a number";
    }
    if (newPassword !== confirmPassword) next.confirm = "Passwords do not match";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
      });
      toast.success("Password updated", { description: "Other sessions have been logged out for safety." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not update your password.";
      toast.error("Update failed", { description: message });
      if (err instanceof ApiError && err.code === "BAD_REQUEST") {
        setErrors({ current: message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-1 text-muted-foreground">Manage your administrator account.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-primary" />
                Account
              </CardTitle>
              <CardDescription>Your administrator profile</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-xl font-semibold text-primary">
                  {initials(user?.name ?? "A")}
                </div>
                <div>
                  <p className="text-lg font-semibold leading-tight">{user?.name}</p>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  <Badge variant="info" className="mt-1.5 gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    Administrator
                  </Badge>
                </div>

              </div>
              <Separator className="my-5" />
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex justify-between">
                  <span>Role</span>
                  <span className="font-medium text-foreground capitalize">{user?.role}</span>
                </div>
                <div className="flex justify-between">
                  <span>Permissions</span>
                  <span className="font-medium text-foreground">Full resource & category management</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Change password */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-primary" />
                Change password
              </CardTitle>
              <CardDescription>Updating your password signs out your other devices</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="current-password">Current password</Label>
                  <Input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    aria-invalid={Boolean(errors.current)}
                  />
                  {errors.current ? <p className="text-xs text-destructive">{errors.current}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    aria-invalid={Boolean(errors.next)}
                  />
                  {errors.next ? <p className="text-xs text-destructive">{errors.next}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm new password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    aria-invalid={Boolean(errors.confirm)}
                  />
                  {errors.confirm ? <p className="text-xs text-destructive">{errors.confirm}</p> : null}
                </div>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Updating…
                    </>
                  ) : (
                    "Update password"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Special resource access notice</CardTitle>
          <CardDescription>
            This message appears in a modal when signed-out visitors try to open or download a special resource.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="restricted-resource-message">Visitor message</Label>
          <Textarea
            id="restricted-resource-message"
            value={restrictedMessage}
            onChange={(event) => {
              setRestrictedMessage(event.target.value);
              setMessageError("");
            }}
            placeholder="Tell visitors how to access special resources"
            maxLength={500}
            rows={4}
            disabled={settingsLoading || savingMessage}
            aria-invalid={Boolean(messageError)}
          />
          <div className="flex items-center justify-between gap-3">
            {messageError ? (
              <p className="text-xs text-destructive">{messageError}</p>
            ) : (
              <span className="text-xs text-muted-foreground">{restrictedMessage.length}/500</span>
            )}
            <Button onClick={() => void saveRestrictedMessage()} disabled={settingsLoading || savingMessage}>
              {savingMessage ? "Saving…" : "Save message"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
