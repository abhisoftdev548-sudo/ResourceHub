import { motion } from "motion/react";
import { Mail, Github, MessageSquareHeart, MapPin } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-5">
        {/* Info panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-2"
        >
          <span className="text-sm font-semibold uppercase tracking-wider text-primary">Get in touch</span>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            We'd love to hear from you
          </h1>
          <p className="mt-4 text-balance text-lg text-muted-foreground">
            Questions, feedback, bug reports or ideas for new features — every message helps make Class Resource Hub
            better for your class.
          </p>

          <div className="mt-8 space-y-4">
            <a
              href="mailto:developer@resourcehub.dev"
              className="flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Email the developer</p>
                <p className="text-sm text-muted-foreground">developer@resourcehub.dev</p>
              </div>
            </a>

            <a
              href="https://github.com/abhisoftdev548-sudo/ResourcesHub"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Github className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">GitHub</p>
                <p className="text-sm text-muted-foreground">Issues, ideas & source code</p>
              </div>
            </a>

            <div className="flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Made in India</p>
                <p className="text-sm text-muted-foreground">For students everywhere</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Form panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="lg:col-span-3"
        >
          <Card className="shadow-sm">
            <CardHeader>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <MessageSquareHeart className="h-5 w-5" />
              </div>
              <CardTitle className="mt-2">Send a message</CardTitle>
              <CardDescription>
                Fill out the form and your message will be delivered directly to the developer.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ContactForm />
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
