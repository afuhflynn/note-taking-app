import { auth } from "@/lib/auth";
import { checkSharedNoteAccess } from "@/lib/permissions";
import { getShareLink } from "@/lib/share-utils";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  // Check access permissions
  const accessCheck = await checkSharedNoteAccess(token, session?.user?.id);
  if (!accessCheck.hasAccess) {
    return notFound();
  }

  const sharedNote = await getShareLink(token);

  if (!sharedNote) {
    return notFound();
  }
  return {
    title: `${sharedNote.note.title} | Notes App`,
    description: `Note shared by - ${sharedNote.createdBy} | Notes App`,
  };
}

export default async function NoteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="w-screen h-screen">{children}</div>;
}
