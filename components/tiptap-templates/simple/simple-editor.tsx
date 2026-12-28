"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, EditorContext, useEditor } from "@tiptap/react";

// --- Tiptap Core Extensions ---
import { StarterKit } from "@tiptap/starter-kit";
import { Image } from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TextAlign } from "@tiptap/extension-text-align";
import { Typography } from "@tiptap/extension-typography";
import { Highlight } from "@tiptap/extension-highlight";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { Selection } from "@tiptap/extensions";

// --- UI Primitives ---
import { Button } from "@/components/tiptap-ui-primitive/button";
import { Spacer } from "@/components/tiptap-ui-primitive/spacer";
import {
  Toolbar,
  ToolbarGroup,
  ToolbarSeparator,
} from "@/components/tiptap-ui-primitive/toolbar";

// --- Tiptap Node ---
import { ImageUploadNode } from "@/components/tiptap-node/image-upload-node/image-upload-node-extension";
import { HorizontalRule } from "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node-extension";
import "@/components/tiptap-node/blockquote-node/blockquote-node.scss";
import "@/components/tiptap-node/code-block-node/code-block-node.scss";
import "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node.scss";
import "@/components/tiptap-node/list-node/list-node.scss";
import "@/components/tiptap-node/image-node/image-node.scss";
import "@/components/tiptap-node/heading-node/heading-node.scss";
import "@/components/tiptap-node/paragraph-node/paragraph-node.scss";

// --- Tiptap UI ---
import { HeadingDropdownMenu } from "@/components/tiptap-ui/heading-dropdown-menu";
import { ImageUploadButton } from "@/components/tiptap-ui/image-upload-button";
import { ListDropdownMenu } from "@/components/tiptap-ui/list-dropdown-menu";
import { BlockquoteButton } from "@/components/tiptap-ui/blockquote-button";
import { CodeBlockButton } from "@/components/tiptap-ui/code-block-button";
import {
  ColorHighlightPopover,
  ColorHighlightPopoverContent,
  ColorHighlightPopoverButton,
} from "@/components/tiptap-ui/color-highlight-popover";
import {
  LinkPopover,
  LinkContent,
  LinkButton,
} from "@/components/tiptap-ui/link-popover";
import { MarkButton } from "@/components/tiptap-ui/mark-button";
import { TextAlignButton } from "@/components/tiptap-ui/text-align-button";
import { UndoRedoButton } from "@/components/tiptap-ui/undo-redo-button";

// --- Icons ---
import { ArrowLeftIcon } from "@/components/tiptap-icons/arrow-left-icon";
import { HighlighterIcon } from "@/components/tiptap-icons/highlighter-icon";
import { LinkIcon } from "@/components/tiptap-icons/link-icon";

// --- Hooks ---
import { useIsBreakpoint } from "@/hooks/use-is-breakpoint";
import { useWindowSize } from "@/hooks/use-window-size";
import { useCursorVisibility } from "@/hooks/use-cursor-visibility";

// --- Lib ---
import { cn, handleImageUpload, MAX_FILE_SIZE } from "@/lib/tiptap-utils";
import { toast } from "sonner";

// --- Styles ---
import "@/components/tiptap-templates/simple/simple-editor.scss";

import { ThemeToggle } from "@/components/theme-toggle";
import { useAppStore } from "@/store/app.store";
import { useAutoSave } from "@/hooks/use-auto-save";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useAICompletion } from "@/hooks/use-ai-completion";
import { AISuggestionWidget } from "@/components/editor/ai-suggestion-widget";
import { Download, ClipboardImport } from "lucide-react";
import TurndownService from "turndown";


const MainToolbarContent = ({
  onHighlighterClick,
  onLinkClick,
  isMobile,
  showThemeToggle,
  onExportMarkdown,
  onImportMarkdown,
}: {
  onHighlighterClick: () => void;
  onLinkClick: () => void;
  isMobile: boolean;
  showThemeToggle: boolean;
  onExportMarkdown: () => void;
  onImportMarkdown: () => void;
}) => {
  const { newNote, currentNote } = useAppStore();
  return (
    <>
      <Spacer />

      <ToolbarGroup>
        <UndoRedoButton action="undo" />
        <UndoRedoButton action="redo" />
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <HeadingDropdownMenu levels={[1, 2, 3, 4]} portal={isMobile} />
        <ListDropdownMenu
          types={["bulletList", "orderedList", "taskList"]}
          portal={isMobile}
        />
        <BlockquoteButton />
        <CodeBlockButton />
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <MarkButton type="bold" />
        <MarkButton type="italic" />
        <MarkButton type="strike" />
        <MarkButton type="code" />
        <MarkButton type="underline" />
        {!isMobile ? (
          <ColorHighlightPopover />
        ) : (
          <ColorHighlightPopoverButton onClick={onHighlighterClick} />
        )}
        {!isMobile ? <LinkPopover /> : <LinkButton onClick={onLinkClick} />}
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <MarkButton type="superscript" />
        <MarkButton type="subscript" />
      </ToolbarGroup>

      <ToolbarSeparator />

      <ToolbarGroup>
        <TextAlignButton align="left" />
        <TextAlignButton align="center" />
        <TextAlignButton align="right" />
        <TextAlignButton align="justify" />
      </ToolbarGroup>

      <ToolbarSeparator />

      {(newNote || currentNote) && (
        <ToolbarGroup>
          <ImageUploadButton text="Add" />
        </ToolbarGroup>
      )}

      <ToolbarSeparator />

      <ToolbarGroup>
        <Button
          data-style="ghost"
          onClick={onExportMarkdown}
          className="tiptap-button-icon"
          title="Export to Markdown"
        >
          <Download className="h-4 w-4" />
        </Button>
        <Button
          data-style="ghost"
          onClick={onImportMarkdown}
          className="tiptap-button-icon"
          title="Import from Markdown"
        >
          <ClipboardImport className="h-4 w-4" />
        </Button>
      </ToolbarGroup>

      <Spacer />

      {isMobile && <ToolbarSeparator />}

      {showThemeToggle && (
        <ToolbarGroup>
          <ThemeToggle />
        </ToolbarGroup>
      )}
    </>
  );
};

const MobileToolbarContent = ({
  type,
  onBack,
}: {
  type: "highlighter" | "link";
  onBack: () => void;
}) => (
  <>
    <ToolbarGroup>
      <Button data-style="ghost" onClick={onBack}>
        <ArrowLeftIcon className="tiptap-button-icon" />
        {type === "highlighter" ? (
          <HighlighterIcon className="tiptap-button-icon" />
        ) : (
          <LinkIcon className="tiptap-button-icon" />
        )}
      </Button>
    </ToolbarGroup>

    <ToolbarSeparator />

    {type === "highlighter" ? (
      <ColorHighlightPopoverContent />
    ) : (
      <LinkContent />
    )}
  </>
);

export function SimpleEditor({
  className,
  contentClass,
  showThemeToggle = true,
  content,
  disabled,
}: {
  className?: string;
  contentClass?: string;
  showThemeToggle?: boolean;
  content: unknown;
  disabled?: boolean;
}) {
  const isMobile = useIsBreakpoint();
  const { height } = useWindowSize();
  const [mobileView, setMobileView] = useState<"main" | "highlighter" | "link">(
    "main",
  );
  const [aiSuggestion, setAiSuggestion] = useState<string>("");
  const [showAiWidget, setShowAiWidget] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const {
    setEditContent,
    newNote,
    setNewNote,
    editContent,
    setContentUpdated,
    currentNote,
  } = useAppStore();

  // Auto-save hook
  const { forceSave } = useAutoSave(2000); // 2 second debounce
  const { generateCompletion, isLoading: isAILoading } = useAICompletion({
    onError(error) {
      console.error({ error: `AI completion failed: ${error.message}` });
      setShowAiWidget(false);
    },
    onSuccess(completion) {
      console.log({ message: `AI completion went correctly: ${completion}` });
      setAiSuggestion(completion);
      setShowAiWidget(true);
    },
  });

  // AI suggestion handlers
  const handleAcceptSuggestion = () => {
    if (!editor || !aiSuggestion) return;

    const { from } = editor.state.selection;
    editor.chain().focus().insertContentAt(from, aiSuggestion).run();

    setAiSuggestion("");
    setShowAiWidget(false);
  };

  const handleRejectSuggestion = () => {
    setAiSuggestion("");
    setShowAiWidget(false);
  };

  const handleTriggerAI = async () => {
    if (!editor) return;

    const { from } = editor.state.selection;
    const text = editor.state.doc.textBetween(0, from);

    setShowAiWidget(true);
    await generateCompletion(text.slice(-100)); // Use last 100 chars as context
  };

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        autocomplete: "on",
        autocorrect: "off",
        autocapitalize: "on",

        "aria-label": "Main content area, start typing to enter text.",
        class: "simple-editor",
      },
    },
    extensions: [
      StarterKit.configure({
        horizontalRule: false,
        link: {
          openOnClick: false,
          enableClickSelection: true,
        },
      }),
      HorizontalRule,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight.configure({ multicolor: true }),
      Image,
      Typography,
      Superscript,
      Subscript,
      Selection,
      ImageUploadNode.configure({
        accept: "image/*",
        maxSize: MAX_FILE_SIZE,
        limit: 3,
        upload: handleImageUpload,
        onError: (error) => console.error("Upload failed:", error),
      }),
    ],
    content: content || "",
    onUpdate(props) {
      // generateCompletion(props.editor.$doc.textContent);
      if (props && props.editor?.isFocused) {
        // Compare actual content (not just doc size) so same-length edits
        // are correctly marked as unsaved.
        const currentContent = props.editor?.$doc.content.toJSON();
        const previousContent = currentNote?.content;
        if (JSON.stringify(currentContent) !== JSON.stringify(previousContent)) {
          setContentUpdated(true);
        }

        if (newNote) {
          setNewNote({
            ...newNote,
            size: props.editor?.$doc.content.size,
            content: props.editor?.$doc.content.toJSON(),
          });
        }
        if (editContent) {
          setEditContent(props.editor?.$doc.content.toJSON());
        }
      }
    },
  });

  // ==================== MARKDOWN IMPORT/EXPORT ====================

  const handleExportMarkdown = () => {
    if (!editor) return;
    const html = editor.getHTML();
    const turndownService = new TurndownService({
      headingStyle: "atx",
      hr: "---",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
    });
    const markdown = turndownService.turndown(html);
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const noteTitle = (currentNote?.title || newNote?.title || "note").replace(
      /[^a-z0-9]/gi,
      "_",
    );
    a.download = `${noteTitle}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Exported to Markdown");
  };

  const handleImportMarkdown = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".md,.markdown,text/markdown";
    input.onchange = async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      if (!editor) return;
      // Convert markdown to simple Tiptap JSON (paragraphs)
      const paragraphs = text.split(/\n\n+/).filter((p) => p.trim());
      const doc = {
        type: "doc",
        content: paragraphs.map((p) => ({
          type: "paragraph",
          content: [{ type: "text", text: p }],
        })),
      };
      editor.commands.setContent(doc);
      toast.success("Imported from Markdown");
    };
    input.click();
  };

  const rect = useCursorVisibility({
    editor,
    overlayHeight: toolbarRef.current?.getBoundingClientRect().height ?? 0,
  });

  useEffect(() => {
    if (!isMobile && mobileView !== "main") {
      setMobileView("main");
    }
  }, [isMobile, mobileView]);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onSave: forceSave,
    handleTriggerAI,
    handleAcceptSuggestion,
    handleRejectSuggestion,
  });

  return (
    <div className={cn("simple-editor-wrapper", className)}>
      <EditorContext.Provider value={{ editor }}>
        <Toolbar
          ref={toolbarRef}
          style={{
            ...(isMobile
              ? {
                  bottom: `calc(100% - ${height - rect.y}px)`,
                }
              : {}),
          }}
          aria-disabled={disabled}
        >
          {mobileView === "main" ? (
            <MainToolbarContent
              onHighlighterClick={() => setMobileView("highlighter")}
              onLinkClick={() => setMobileView("link")}
              isMobile={isMobile}
              showThemeToggle={showThemeToggle}
              onExportMarkdown={handleExportMarkdown}
              onImportMarkdown={handleImportMarkdown}
            />
          ) : (
            <MobileToolbarContent
              type={mobileView === "highlighter" ? "highlighter" : "link"}
              onBack={() => setMobileView("main")}
            />
          )}
        </Toolbar>

        <EditorContent
          editor={editor}
          role="presentation"
          className={cn("simple-editor-content", contentClass)}
          readOnly={disabled}
        />

        {/* AI Suggestion Widget */}
        {showAiWidget && (
          <AISuggestionWidget
            editor={editor}
            suggestion={aiSuggestion}
            isLoading={isAILoading}
            onAccept={handleAcceptSuggestion}
            onReject={handleRejectSuggestion}
          />
        )}
      </EditorContext.Provider>
    </div>
  );
}
