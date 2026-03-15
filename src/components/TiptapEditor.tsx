import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Color } from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { Highlight } from '@tiptap/extension-highlight';
import { Button } from "@/src/components/ui/button";
import { useEffect, useState } from 'react';

export const TiptapEditor = ({ content, onChange }: { content: string, onChange: (content: string) => void }) => {
  const [_, setTick] = useState(0);
  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
    ],
    content: content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
      setTick(t => t + 1);
    },
    onSelectionUpdate: () => setTick(t => t + 1),
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) {
    return null;
  }

  return (
    <div className="flex flex-col h-full border border-[#d1ccc0] bg-white">
      <div className="border-b border-[#d1ccc0] p-2 flex gap-1 flex-wrap items-center bg-[#f9f7f2]">
        <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'bg-[#d1ccc0]' : ''}>Bold</Button>
        <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'bg-[#d1ccc0]' : ''}>Italic</Button>
        <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={editor.isActive('heading', { level: 1 }) ? 'bg-[#d1ccc0]' : ''}>H1</Button>
        <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={editor.isActive('heading', { level: 2 }) ? 'bg-[#d1ccc0]' : ''}>H2</Button>
        
        <div className="flex items-center gap-1 px-2 border border-[#d1ccc0] rounded-none h-9">
          <label className="text-xs font-medium text-[#1a1a1a]">Text:</label>
          <input 
            type="color" 
            onInput={(e) => editor.chain().focus().setColor((e.target as HTMLInputElement).value).run()} 
            value={editor.getAttributes('textStyle').color || '#000000'}
            className="w-6 h-6 rounded-none cursor-pointer border-0 p-0"
          />
        </div>
        
        <div className="flex items-center gap-1 px-2 border border-[#d1ccc0] rounded-none h-9">
          <label className="text-xs font-medium text-[#1a1a1a]">Highlight:</label>
          <input 
            type="color" 
            onInput={(e) => editor.chain().focus().toggleHighlight({ color: (e.target as HTMLInputElement).value }).run()} 
            value={editor.getAttributes('highlight').color || '#ffff00'}
            className="w-6 h-6 rounded-none cursor-pointer border-0 p-0"
          />
        </div>
        
        <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().unsetAllMarks().run()}>Clear</Button>
      </div>
      <EditorContent editor={editor} className="p-4 flex-1 prose max-w-none font-serif" />
    </div>
  );
};
