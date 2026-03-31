'use client';

import {useState} from 'react';

export interface AccordionItem {
  title: string;
  content: string;
}

export interface AccordionComponentProps {
  data?: AccordionItem[];
  variant?: 'dark' | 'light';
}

interface ExpandedItems {
  [key: number]: boolean;
}

export const AccordionComponent: React.FC<AccordionComponentProps> = ({
  data = [],
  variant = 'dark',
}) => {
  const [expandedItems, setExpandedItems] = useState<ExpandedItems>({});

  const toggleAccordion = (index: number): void => {
    setExpandedItems((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const isLight = variant === 'light';
  const textColor = isLight ? 'text-black' : 'text-white';
  const borderColor = isLight ? 'border-black' : 'border-white';
  const bodyTextColor = isLight ? 'text-black/70' : 'text-white';

  return (
    <div className="flex w-full flex-col items-start gap-3">
      {data.map((item: AccordionItem, index: number) => {
        const isExpanded: boolean = expandedItems[index] || false;

        return (
          <div key={index} className="w-full">
            <div className={`flex pb-3 flex-col justify-center items-center gap-[10px] self-stretch border-b ${borderColor}`}>
              <div
                className="flex justify-center items-center gap-[10px] self-stretch cursor-pointer"
                onClick={() => toggleAccordion(index)}
              >
                <div className={`flex-[1_0_0] ${textColor} font-[family-name:var(--font-google-sans)] text-base md:text-[20px] not-italic font-medium leading-normal`}>
                  {item.title}
                </div>
                <div className={`w-[28px] h-[28px] md:w-[36px] md:h-[36px] flex items-center justify-center`}>
                  {isExpanded ? (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 10H16" stroke={isLight ? '#000' : '#fff'} strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M10 4V16M4 10H16" stroke={isLight ? '#000' : '#fff'} strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  )}
                </div>
              </div>
              {isExpanded && (
                <div className="flex pb-6 justify-center items-center gap-[10px] self-stretch">
                  <div className={`flex-[1_0_0] ${bodyTextColor} font-[family-name:var(--font-google-sans)] text-sm md:text-[16px] not-italic font-normal leading-normal`}>
                    {item.content}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
