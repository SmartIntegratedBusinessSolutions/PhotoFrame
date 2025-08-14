
import { useState, useEffect } from 'react';
import { ImageUploader } from '@/components/ImageUploader';
import { toast } from 'sonner';
import { useDebug } from '@/hooks/use-debug';

const STEPS = [
  { label: 'Upload', desc: 'Upload your profile picture' },
  { label: 'Select Frame', desc: 'Choose your preferred frame' },
  { label: 'Edit', desc: 'Position and adjust your image' },
];

// Frame options with only the new frame
const FRAME_OPTIONS = [
  {
    id: 1,
    label: 'Awooda Frame',
    imageUrl: 'https://qngonkpusacuupcwnlyj.supabase.co/storage/v1/object/public/elements/Caasimad.png',
    thumbUrl: 'https://qngonkpusacuupcwnlyj.supabase.co/storage/v1/object/public/elements/Caasimad.png',
  },
];

import { ImageEditor } from '@/components/ImageEditor';

const Index = () => {
  const [step, setStep] = useState(0);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [selectedFrame, setSelectedFrame] = useState(FRAME_OPTIONS[0]);
  const [isLoading, setIsLoading] = useState(true);

  useDebug();

  useEffect(() => {
    setIsLoading(false);
  }, []);

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setUploadedImage(e.target.result as string);
        toast.success('Image uploaded successfully!');
        setStep(1);
      }
    };
    reader.onerror = (error) => {
      console.error('Error reading file:', error);
      toast.error('Error uploading image. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  // Styles
  const darkBg = 'bg-[#0A1446] min-h-screen flex items-center justify-center p-4';
  const card = 'bg-[#10194E] rounded-2xl shadow-xl flex flex-col w-full max-w-5xl min-h-[600px] max-h-[90vh] overflow-hidden';
  const stepper = 'flex flex-row items-center justify-center py-2 md:py-4 px-2 md:px-8 w-full'; // Removed border-b and made it always horizontal
  const main = 'flex-1 flex flex-col justify-center items-center p-4 md:p-12 overflow-y-auto';
  const stepCircle = (active: boolean) => `rounded-full w-8 h-8 md:w-10 md:h-10 flex items-center justify-center text-sm md:text-lg font-bold border-2 ${active ? 'border-white bg-blue-700 text-white' : 'border-blue-700 bg-[#10194E] text-blue-300'}`;
  const stepLabel = (active: boolean) => `text-xs md:text-base font-semibold ${active ? 'text-white' : 'text-blue-300'}`;
  const stepDesc = 'text-xs text-blue-200';
  const logo = 'text-xl md:text-3xl font-extrabold text-white mb-4 md:mb-6 tracking-tight';
  const subtitle = 'text-blue-200 mb-8';
  const blueBtn = 'bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded px-4 md:px-6 py-2 shadow transition text-sm md:text-base';
  const frameBtn = (active: boolean) => `flex flex-col items-center border-2 rounded-lg p-2 mx-1 md:mx-2 transition shadow ${active ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-[#10194E]'}`;

  if (isLoading) {
    return (
      <div className={darkBg}>
        <div className="text-center text-white">
          <p className="text-lg">Loading application...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={darkBg}>
      <div className={card}>
        {/* Stepper at the very top, no heading, no border */}
        <div className={stepper}>
          <div className="w-full flex flex-row items-center justify-center gap-2 md:gap-4">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={stepCircle(i === step)}>{i + 1}</div>
                  <div className={stepLabel(i === step)}>{s.label}</div>
                  {s.desc && <div className={stepDesc}>{s.desc}</div>}
                </div>
                {i < STEPS.length - 1 && <div className="w-4 md:w-8 h-0.5 bg-blue-900 mx-2 md:mx-4" />}
              </div>
            ))}
          </div>
        </div>
        {/* Main content */}
        <div className={main}>
          {step === 0 && (
            <>
              <div className="text-white text-lg md:text-2xl font-bold mb-2">Step 1/3</div>
              <div className="text-white text-xl md:text-3xl font-extrabold mb-4 md:mb-6 text-center">Upload Your Photo</div>
              <ImageUploader onImageUpload={handleImageUpload} />
            </>
          )}
          {step === 1 && uploadedImage && (
            <>
              <div className="text-white text-lg md:text-2xl font-bold mb-2">Step 2/3</div>
              <div className="text-white text-xl md:text-3xl font-extrabold mb-4 md:mb-6 text-center">Choose Desired Frame</div>
              <div className="flex flex-row items-center justify-center w-full overflow-x-auto mb-6 md:mb-8 px-4">
                {FRAME_OPTIONS.map(frame => (
                  <button
                    key={frame.id}
                    className={frameBtn(selectedFrame?.id === frame.id)}
                    onClick={() => setSelectedFrame(frame)}
                  >
                    <img src={frame.thumbUrl} alt={frame.label} className="w-16 h-16 md:w-24 md:h-24 object-contain mb-2 rounded-full border-4 border-blue-200" />
                    <span className="font-medium text-white text-xs md:text-sm text-center">{frame.label}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-3 md:gap-4 mt-4 md:mt-6">
                <button className={blueBtn} onClick={() => setStep(0)}>Back</button>
                <button className={blueBtn} onClick={() => setStep(2)} disabled={!selectedFrame}>Next</button>
              </div>
            </>
          )}
          {step === 2 && uploadedImage && selectedFrame && (
            <>
              <div className="text-white text-lg md:text-2xl font-bold mb-2">Step 3/3</div>
              <div className="text-white text-xl md:text-3xl font-extrabold mb-4 md:mb-6 text-center">Edit Image</div>
              <div className="flex flex-col items-center w-full">
                {/* Download button at the top */}
                <ImageEditor
                  image={uploadedImage}
                  onReset={() => setStep(0)}
                  selectedFrame={selectedFrame}
                  showDownloadTop={true}
                />
                <div className="flex gap-3 md:gap-4 mt-4 md:mt-6">
                  <button className={blueBtn} onClick={() => setStep(1)}>Back</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Index;
