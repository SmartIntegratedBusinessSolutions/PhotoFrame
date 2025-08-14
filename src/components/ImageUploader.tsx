
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';

interface ImageUploaderProps {
  onImageUpload: (file: File) => void;
}

export const ImageUploader = ({ onImageUpload }: ImageUploaderProps) => {
  const [isDragging, setIsDragging] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles?.[0]) {
      const file = acceptedFiles[0];
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (!validTypes.includes(file.type)) {
        toast.error('Only .jpg, .jpeg, or .png files are allowed.');
        return;
      }
      if (file.size > maxSize) {
        toast.error('Image size must be less than 10MB.');
        return;
      }
      onImageUpload(file);
    }
  }, [onImageUpload]);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png']
    },
    multiple: false,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
    onDropAccepted: () => setIsDragging(false)
  });

  return (
    <Card className="slide-up w-full max-w-md">
      <div
        {...getRootProps()}
        className={`drop-zone flex flex-col items-center justify-center p-6 md:p-12 border-2 border-dashed rounded-lg cursor-pointer w-full
          ${isDragging ? 'active border-primary bg-primary/5' : 'border-gray-300 hover:border-primary/50'}`}
      >
        <input {...getInputProps()} aria-label="Image file input" />
        <Upload className="w-8 h-8 md:w-12 md:h-12 mb-3 md:mb-4 text-gray-400" />
        <p className="text-base md:text-lg font-medium text-gray-600 mb-2 text-center">Drop your profile picture here</p>
        <p className="text-xs md:text-sm text-gray-400 mb-3 md:mb-4 text-center">or click to select</p>
        <Button variant="secondary" aria-label="Select image" className="text-sm md:text-base">Select Image</Button>
      </div>
    </Card>
  );
};
