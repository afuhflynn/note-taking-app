import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { UTApi } from "uploadthing/server";

const utapi = new UTApi();

export default async function ImageGalleryPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in");
  }

  const images = await prisma.imageAsset.findMany({
    where: {
      userId: session.user.id,
    },
    orderBy: { uploadedAt: "desc" },
  });

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">Image Gallery</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {images.map((image) => (
          <ImageCard key={image.id} image={image} />
        ))}
      </div>
    </div>
  );
}

interface ImageCardProps {
  image: {
    id: string;
    url: string;
    key: string;
    noteId: string | null;
    mimeType: string;
    size: number;
    uploadedAt: Date;
    deletedAt: Date | null;
  };
}

function ImageCard({ image }: ImageCardProps) {
  return (
    <div className="border rounded-lg p-2 flex flex-col items-center gap-2 group">
      <img
        src={image.url}
        alt={image.key}
        className="w-24 h-24 object-cover rounded"
      />
      <div className="text-xs text-muted-foreground truncate w-full text-center">
        {image.key}
      </div>
      <div className="flex gap-1">
        <button className="text-xs text-primary hover:underline">
          Insert into note
        </button>
        <button className="text-xs text-destructive hover:underline">
          Delete
        </button>
      </div>
    </div>
  );
}
