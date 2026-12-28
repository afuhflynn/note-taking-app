import { useAppStore } from "@/store/app.store";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { api } from "@/lib/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Image from "next/image";
import { useState } from "react";
import { Separator } from "../ui/separator";
import { useQueryStates } from "nuqs";
import { searchParamsSchema } from "../nuqs";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

export const RestoreNoteDialog = () => {
  const { currentNote } = useAppStore();
  const [open, onOpenChange] = useState(false);
  const [params, setParams] = useQueryStates(searchParamsSchema);
  const queryClient = useQueryClient();

  // Restore (un-archive) the note — PATCH toggles archived, so on an archived
  // note this sets archived: false.
  const { mutate: restoreNote, isPending: isRestoring } = useMutation({
    mutationFn: async (noteId: string) => await api.note.archive(noteId),
    onSuccess: () => {
      toast.success("Note restored successfully");
      queryClient.invalidateQueries({ queryKey: ["user-notes"] });
      queryClient.invalidateQueries({ queryKey: ["note"] });
    },
    onError: () => {
      toast.error("Failed to restore note");
    },
  });

  useKeyboardShortcuts({
    onRestore() {
      onOpenChange((prev) => !prev);
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild data-restore-note-dialog-trigger>
        <Button
          variant={"outline"}
          size={"lg"}
          disabled={!currentNote}
          className="flex items-center justify-start h-[44px] w-full rounded-[8px] px-[16px] py-[12px] gap-[8px] hover:bg-muted border"
        >
          <Image
            src="/icons/Refresh_Light.svg"
            alt="Refresh icon"
            width={20}
            height={20}
            className="dark:hidden"
          />
          <Image
            src="/icons/Refresh_Dark.svg"
            alt="Refresh icon"
            width={20}
            height={20}
            className="hidden dark:block object-cover"
          />

          <span>Restore Note</span>
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader className="flex gap-6 flex-row items-start">
          <div className="h-[40px] w-[40px] rounded-[8px] bg-muted flex items-center justify-center">
            <Image
              src="/icons/Refresh_Light.svg"
              alt="Refresh icon"
              width={20}
              height={20}
              className="dark:hidden"
            />
            <Image
              src="/icons/Refresh_Dark.svg"
              alt="Refresh icon"
              width={20}
              height={20}
              className="hidden dark:block object-cover"
            />
          </div>
          <div className="flex flex-col gap-4">
            <DialogTitle>Restore Note</DialogTitle>
            <DialogDescription>
              Are you sure you want to restore this note? You can archive it
              anytime.
            </DialogDescription>
          </div>
        </DialogHeader>
        <Separator className="my-2" />
        <DialogFooter className="gap-4">
          <Button
            className="px-[16px] py-[12px] gap-[8px] rounded-[8px] text-[14px] w-[78px] h-[41px]"
            variant={"secondary"}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="px-[16px] py-[12px] gap-[8px] rounded-[8px] text-[14px] w-[110px] h-[41px]"
            disabled={isRestoring}
            onClick={() => {
              restoreNote(currentNote?.id!);
              onOpenChange(false);
              setParams({ ...params, id: null });
            }}
          >
            Restore Note
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
