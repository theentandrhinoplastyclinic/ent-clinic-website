import React from 'react';
import {Film, FolderOpen, Image as ImageIcon, Images, Play, Video} from 'lucide-react';
import {GalleryEntry} from '../data/clinicData';

export function ClinicCrest({className = 'w-11 h-11'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" stroke="#B69149" strokeWidth="1.25" />
      <circle cx="32" cy="32" r="24" stroke="#FAF7F0" strokeOpacity="0.28" strokeWidth="0.9" />
      <path
        d="M32 14C29.5 23 25 30 22 36.5C20.2 40.4 22.8 45 27.2 45C29.7 45 31.1 43.2 32 41.2C32.9 43.2 34.3 45 36.8 45C41.2 45 43.8 40.4 42 36.5C39 30 34.5 23 32 14Z"
        stroke="#FAF7F0"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M32 19V40" stroke="#B69149" strokeWidth="1.25" strokeLinecap="round" />
      <path
        d="M25.5 34.5C28 33.4 36 33.4 38.5 34.5"
        stroke="#B69149"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ServiceLineIcon({
  id,
  className = 'w-9 h-9',
}: {
  id:
    | 'ear'
    | 'sinus'
    | 'rhinoplasty'
    | 'throat'
    | 'paediatric'
    | 'neck'
    | 'otoplasty'
    | 'general-ent'
    | 'endoscope';
  className?: string;
}) {
  switch (id) {
    case 'otoplasty':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path
            d="M15.8 17.2C15.2 11.4 18.8 7.5 23.6 7.5C28.4 7.5 31.4 11.2 31.2 16.4C31 20.8 28.4 23.6 26.8 26.6C25.6 28.9 25 32.4 21.6 32.8C19 33.1 17.4 31.2 17.5 28.6"
            stroke="#F5F1E8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M19.8 17C19.8 13.8 21.8 11.8 24.4 12C26.8 12.2 27.6 14.8 26.6 17.4C25.6 19.8 23.4 20.6 22.8 23.2"
            stroke="#DFC388"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M12.4 13.5C10.5 17.2 10.5 22.4 12.6 26.4"
            stroke="#DFC388"
            strokeOpacity="0.8"
            strokeWidth="1.2"
            strokeDasharray="2 2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'rhinoplasty':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path
            d="M14.05 4.05C13.9 7.2 14.3 9.4 16.3 12.2C18.8 15.8 22.8 21 25.8 25.2C27.6 27.8 28 29.8 26.8 31.5C25.5 32.8 22.3 32.5 20.1 35.8"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.4 34C17.3 32.4 20.4 30.8 21.9 31.7"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.6 32.1C12.3 32.9 12.6 34.1 14.2 34.8"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'ear':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path
            d="M15.4 16.8C15 11.2 18.8 7.5 23.8 7.5C28.6 7.5 31.6 11.2 31.4 16.4C31.2 21 28.4 23.8 26.8 26.8C25.5 29.2 24.8 32.5 21.4 32.8C18.8 33 17.2 31 17.4 28.4"
            stroke="#F5F1E8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M19.5 17C19.5 13.6 21.6 11.6 24.2 11.8C26.5 12 27.4 14.4 26.4 17.2C25.4 19.8 22.8 20.4 22.2 23.2C21.8 24.8 22.6 26 21.4 27"
            stroke="#F5F1E8"
            strokeOpacity="0.85"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M18.8 20.6C20.2 20.8 20.8 22.2 19.6 23.5"
            stroke="#F5F1E8"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M12.2 16.5C10.8 18.6 10.8 21.4 12.2 23.5M9.4 14.5C7.3 17.8 7.3 22.2 9.4 25.5"
            stroke="#DFC388"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'sinus':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Plain human face outline */}
          <path
            d="M20 3.6C13.2 3.6 9 8.2 9 15.2C9 20.5 9.8 25.8 12.2 29.8C14.4 33.4 17.2 36 20 36C22.8 36 25.6 33.4 27.8 29.8C30.2 25.8 31 20.5 31 15.2C31 8.2 26.8 3.6 20 3.6Z"
            stroke="#F5F1E8"
            strokeOpacity="0.9"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Plain eyes */}
          <ellipse
            cx="14.3"
            cy="15"
            rx="1.5"
            ry="0.95"
            stroke="#F5F1E8"
            strokeOpacity="0.8"
            strokeWidth="1.1"
          />
          <ellipse
            cx="25.7"
            cy="15"
            rx="1.5"
            ry="0.95"
            stroke="#F5F1E8"
            strokeOpacity="0.8"
            strokeWidth="1.1"
          />
          {/* Plain nose */}
          <path
            d="M20 15.8V23.8M18.1 24.3C19.2 25.3 20.8 25.3 21.9 24.3"
            stroke="#F5F1E8"
            strokeOpacity="0.85"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Plain mouth */}
          <path
            d="M17.2 30C18.7 30.8 21.3 30.8 22.8 30"
            stroke="#F5F1E8"
            strokeOpacity="0.75"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Frontal sinuses */}
          <path
            d="M13.2 12.2C13 9.2 15.2 7.5 17.6 8.3C18.7 8.7 19.2 10.2 18.6 12.1C16.9 12.7 14.7 12.8 13.2 12.2Z"
            fill="#DFC388"
            fillOpacity="0.18"
            stroke="#DFC388"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M26.8 12.2C27 9.2 24.8 7.5 22.4 8.3C21.3 8.7 20.8 10.2 21.4 12.1C23.1 12.7 25.3 12.8 26.8 12.2Z"
            fill="#DFC388"
            fillOpacity="0.18"
            stroke="#DFC388"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Ethmoid air cells */}
          <path
            d="M16.9 17.4C16.9 16.2 17.9 15.7 18.5 16.4C18.9 17 18.7 18.5 18 18.9C17.3 19.2 16.9 18.3 16.9 17.4Z"
            fill="#DFC388"
            fillOpacity="0.18"
            stroke="#DFC388"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d="M23.1 17.4C23.1 16.2 22.1 15.7 21.5 16.4C21.1 17 21.3 18.5 22 18.9C22.7 19.2 23.1 18.3 23.1 17.4Z"
            fill="#DFC388"
            fillOpacity="0.18"
            stroke="#DFC388"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          {/* Maxillary cheek sinuses */}
          <path
            d="M11.6 21.6C11.8 19.6 14 19.1 15.6 20C16.6 20.6 16.7 22.8 16.1 25.1C15.6 26.8 13.7 27.3 12.4 26.1C11.5 25.1 11.4 23.3 11.6 21.6Z"
            fill="#DFC388"
            fillOpacity="0.18"
            stroke="#DFC388"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M28.4 21.6C28.2 19.6 26 19.1 24.4 20C23.4 20.6 23.3 22.8 23.9 25.1C24.4 26.8 26.3 27.3 27.6 26.1C28.5 25.1 28.6 23.3 28.4 21.6Z"
            fill="#DFC388"
            fillOpacity="0.18"
            stroke="#DFC388"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'throat':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path
            d="M20 4.5C22.7 6.7 23.3 10.4 20 12.6C16.7 10.4 17.3 6.7 20 4.5Z"
            stroke="#DFC388"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M9.8 9.2L10.8 13.5C13.8 12.1 17.1 12.3 20 14.5C22.9 12.3 26.2 12.1 29.2 13.5L30.2 9.2"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10.8 13.5L12.3 23.2C12.8 25.2 16 26.6 20 26.6C24 26.6 27.2 25.2 27.7 23.2L29.2 13.5"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 16.8L15.6 23M20 16.8L24.4 23"
            stroke="#DFC388"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M15.8 26.2V36.2M24.2 26.2V36.2"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M16.2 29.8C18.6 30.6 21.4 30.6 23.8 29.8M16.2 33.6C18.6 34.4 21.4 34.4 23.8 33.6"
            stroke="#DFC388"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'paediatric':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <g transform="translate(40 0) scale(-1 1)">
            <path
              d="M27.76 4.96C28.95 4.79 29.67 4.89 30.87 5.15C32.07 5.41 32.43 5.69 33.2 6.12C33.97 6.55 33.98 6.88 34.36 7.09C34.74 7.3 34.86 7 34.95 7.09C35.04 7.18 34.58 7.01 34.75 7.48C34.92 7.95 35.55 8.16 35.72 9.23C35.89 10.3 35.36 11.48 35.53 12.33C35.7 13.18 36.29 12.81 36.5 13.11C36.71 13.41 36.59 13.52 36.5 13.69C36.41 13.86 36.15 13.59 36.11 13.89C36.07 14.19 36.65 14.24 36.31 15.05C35.97 15.86 35.63 16.97 34.56 17.57C33.49 18.17 32 17.34 31.45 17.77C30.9 18.2 31.95 18.66 32.04 19.51C32.13 20.36 32.14 20.58 31.84 21.65C31.54 22.72 31.15 23.52 30.68 24.37C30.21 25.22 29.8 24.59 29.71 25.53C29.62 26.47 29.82 27.61 30.29 28.64C30.76 29.67 31.2 29.72 31.84 30.19C32.48 30.66 32.94 30.51 33.2 30.77C33.46 31.03 33.39 31.19 33.01 31.36C32.62 31.53 31.83 31.38 31.45 31.55C31.07 31.72 30.83 31.62 31.26 32.13C31.69 32.64 33.01 33.32 33.39 33.88C33.77 34.44 33.27 34.4 33.01 34.66C32.75 34.92 32.74 34.96 32.23 35.04C31.72 35.12 31.49 35.3 30.68 35.04C29.87 34.78 29.61 34.9 28.54 33.88C27.47 32.86 26.8 31.8 25.82 30.39C24.84 28.98 24.89 27.94 24.08 27.47C23.27 27 23 28.04 22.14 28.25C21.28 28.46 21 27.93 20.19 28.44C19.38 28.95 19 29.77 18.45 30.58C17.9 31.39 18.14 31.49 17.67 32.13C17.2 32.77 17.08 33.19 16.31 33.49C15.54 33.79 15.42 33.53 14.18 33.49C12.94 33.45 12.18 33.64 10.68 33.3C9.18 32.96 8.66 31.94 7.38 31.94C6.1 31.94 5.67 33.04 4.86 33.3C4.05 33.56 3.99 33.27 3.69 33.1C3.39 32.93 3.41 32.95 3.5 32.52C3.59 32.09 3.35 32.14 4.08 31.16C4.81 30.18 5.99 28.79 6.8 28.06C7.61 27.33 7.3 27.69 7.77 27.86C8.24 28.03 8.47 28.62 8.94 28.83C9.41 29.04 9.91 29.21 9.91 28.83C9.91 28.45 9.88 27.6 8.94 27.09C8 26.58 6.54 26.76 5.64 26.5C4.74 26.24 4.9 26.13 4.86 25.92C4.82 25.71 4.37 25.83 5.44 25.53C6.51 25.23 8.47 24.94 9.71 24.56C10.95 24.18 10.64 23.96 11.07 23.79C11.5 23.62 11.39 23.66 11.65 23.79C11.91 23.92 12.03 23.99 12.24 24.37C12.45 24.75 12.45 26.04 12.62 25.53C12.79 25.02 12.62 23.19 13.01 22.04C13.39 20.89 13.81 20.8 14.37 20.29C14.93 19.78 14.39 19.8 15.54 19.71C16.69 19.62 17.94 20.11 19.61 19.9C21.28 19.69 22.08 19.17 23.11 18.74C24.14 18.31 23.76 18.39 24.27 17.96C24.78 17.53 25.14 17.4 25.44 16.8C25.74 16.2 25.67 15.8 25.63 15.24C25.59 14.68 25.5 14.61 25.24 14.27C24.98 13.93 24.8 14.37 24.46 13.69C24.12 13.01 23.82 12.36 23.69 11.17C23.56 9.98 23.75 9.11 23.88 8.26C24.01 7.41 23.93 7.8 24.27 7.29C24.61 6.78 24.67 6.44 25.44 5.93C26.21 5.42 26.57 5.13 27.76 4.96Z"
              fill="#F5F1E8"
            />
          </g>
        </svg>
      );
    case 'neck':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <path
            d="M10.4 7.2C11.4 10.8 14 13.1 17.6 14C19.3 14.4 20.7 14.4 22.4 14C26 13.1 28.6 10.8 29.6 7.2"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.7 13C15.1 16.8 14.7 20.9 13.1 23.9C11.5 26.9 8.8 28.7 5.8 30.2"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M25.3 13C24.9 16.8 25.3 20.9 26.9 23.9C28.5 26.9 31.2 28.7 34.2 30.2"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M10.8 32.1C13.6 29.9 16.7 29.7 18.9 31.1C19.6 31.5 20.4 31.5 21.1 31.1C23.3 29.7 26.4 29.9 29.2 32.1"
            stroke="#F5F1E8"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="M18.3 16.3C19.4 17 20.6 17 21.7 16.3"
            stroke="#DFC388"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M20 20.5C18.7 18.3 15.7 18.6 15.6 21.7C15.5 24.4 17.9 25.6 19.6 23.7C19.9 23.4 20.1 23.4 20.4 23.7C22.1 25.6 24.5 24.4 24.4 21.7C24.3 18.6 21.3 18.3 20 20.5Z"
            fill="#DFC388"
            fillOpacity="0.18"
            stroke="#DFC388"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'general-ent':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Otoscope (left) */}
          <rect
            x="8.5"
            y="18.5"
            width="4.5"
            height="15"
            rx="1.6"
            stroke="#F5F1E8"
            strokeWidth="1.4"
          />
          <path
            d="M9.8 23.8H11.7M9.8 27.6H11.7"
            stroke="#DFC388"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M8.5 18.5V12.5C8.5 11.4 9.4 10.5 10.5 10.5H14V16.8H8.5"
            stroke="#F5F1E8"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M14 11.2L21 12.8V14.6L14 16.2"
            stroke="#DFC388"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Stethoscope (right) */}
          <circle cx="23.5" cy="7.5" r="1.2" fill="#DFC388" />
          <circle cx="32.5" cy="7.5" r="1.2" fill="#DFC388" />
          <path
            d="M23.5 8.5C23 13.8 25 17 28 17C31 17 33 13.8 32.5 8.5"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M28 17V27.8C28 33.4 20.2 33.4 20.2 27.8V27.5"
            stroke="#F5F1E8"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <circle cx="20.2" cy="24.2" r="3.3" stroke="#DFC388" strokeWidth="1.4" />
          <circle cx="20.2" cy="24.2" r="1.1" fill="#DFC388" />
        </svg>
      );
    case 'endoscope':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          {/* Medical Video Monitor (upper right) */}
          <rect
            x="15.5"
            y="4.5"
            width="21"
            height="15.5"
            rx="2"
            stroke="#F5F1E8"
            strokeWidth="1.4"
          />
          <path
            d="M26 20V23.8M22.8 23.8H29.2"
            stroke="#F5F1E8"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {/* Live circular endoscopic view on screen */}
          <circle cx="26" cy="12.2" r="4.5" stroke="#DFC388" strokeWidth="1.3" />
          <path
            d="M23.6 12.4C24.6 10.8 27.4 10.8 28.4 12.4"
            stroke="#DFC388"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <circle cx="26" cy="13.4" r="0.85" fill="#DFC388" />

          {/* Workstation Keyboard Console beneath monitor */}
          <path
            d="M16.6 25.6H35.4L37.1 32.2C37.2 32.8 36.7 33.2 36 33.2H16C15.3 33.2 14.8 32.8 14.9 32.2L16.6 25.6Z"
            stroke="#F5F1E8"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d="M17.8 27.6H19.7M21.3 27.6H23.2M24.8 27.6H26.7M28.3 27.6H30.2M31.8 27.6H34.1"
            stroke="#DFC388"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M17.3 29.4H19.3M20.9 29.4H22.9M24.5 29.4H26.5M28.1 29.4H30.1M31.7 29.4H34.6"
            stroke="#DFC388"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M16.9 31.3H19.5M21.2 31.3H30.6M32.2 31.3H35"
            stroke="#DFC388"
            strokeWidth="1.15"
            strokeLinecap="round"
          />

          {/* Sleek Rigid Hopkins ENT Endoscope & Eyepiece Camera (left) */}
          <g transform="rotate(-18 9 20)">
            {/* Long slender rigid optical shaft with 30-degree distal bevel */}
            <path
              d="M8.3 19.2V5.6L9.7 6.5V19.2"
              stroke="#F5F1E8"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M8.3 5.6L9.7 6.5"
              stroke="#DFC388"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
            {/* Proximal hub & angled fiberoptic light post */}
            <rect
              x="7.4"
              y="19.2"
              width="3.2"
              height="2"
              rx="0.6"
              stroke="#F5F1E8"
              strokeWidth="1.2"
            />
            <path
              d="M7.4 20.2L4.8 18.3"
              stroke="#DFC388"
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            <circle cx="4.6" cy="18.1" r="0.8" fill="#DFC388" />
            {/* Flared endoscope eyepiece funnel */}
            <path
              d="M7.8 21.2L6.8 24.4H11.2L10.2 21.2"
              stroke="#F5F1E8"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M6.6 24.4H11.4"
              stroke="#DFC388"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            {/* Cylindrical camera head coupler */}
            <path
              d="M7 24.4V29C7 30 7.8 30.6 9 30.6C10.2 30.6 11 30 11 29V24.4"
              stroke="#F5F1E8"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </g>

          {/* Video cable connecting camera head to workstation console */}
          <path
            d="M12.3 30.1C13.2 35.6 20.5 36.4 22.2 33.2"
            stroke="#DFC388"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

type CollageTile =
  | {type: 'image'; src: string; alt: string; badge?: string}
  | {type: 'video'; title: string};

function buildCollageTiles(items: GalleryEntry[]): CollageTile[] {
  const tiles: CollageTile[] = [];
  for (const entry of items) {
    if (entry.kind === 'uploaded-photo' && entry.imageUrl) {
      tiles.push({type: 'image', src: entry.imageUrl, alt: entry.title});
    } else if (entry.kind === 'before-after') {
      if (entry.beforeImageUrl) {
        tiles.push({
          type: 'image',
          src: entry.beforeImageUrl,
          alt: `${entry.title} — Before`,
          badge: 'Before',
        });
      }
      if (entry.afterImageUrl) {
        tiles.push({
          type: 'image',
          src: entry.afterImageUrl,
          alt: `${entry.title} — After`,
          badge: 'After',
        });
      }
    } else if (entry.kind === 'tiktok-video') {
      tiles.push({type: 'video', title: entry.title});
    }
    if (tiles.length >= 4) break;
  }
  return tiles.slice(0, 4);
}

export function GalleryEditorialPlate({
  artworkId = 'rhinoplasty',
  title,
  categoryLabel,
  previewItems = [],
  isVideoAlbum = false,
}: {
  artworkId?: 'rhinoplasty' | 'ent' | 'clinical';
  title: string;
  categoryLabel: string;
  minimal?: boolean;
  previewItems?: GalleryEntry[];
  isVideoAlbum?: boolean;
}) {
  const isVideo = isVideoAlbum || artworkId === 'clinical';
  const tiles = buildCollageTiles(previewItems);
  const itemCount = previewItems.length;
  const countLabel =
    itemCount > 0
      ? `${itemCount} ${
          isVideo ? (itemCount === 1 ? 'video' : 'videos') : itemCount === 1 ? 'item' : 'items'
        }`
      : isVideo
      ? 'Video Album'
      : 'Photo Album';

  const renderTile = (tile: CollageTile, idx: number, extraClass = '') => {
    if (tile.type === 'image') {
      return (
        <div
          key={idx}
          className={`relative overflow-hidden rounded-[4px] bg-[#0F2117] border border-[#DFC388]/15 protected-media-stage ${extraClass}`}
        >
          <img
            src={tile.src}
            alt={tile.alt}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] protected-media"
          />
          {tile.badge && (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0B1710]/85 border border-[#DFC388]/25 text-[#DFC388] text-[9px] font-semibold tracking-[0.06em] uppercase">
              {tile.badge}
            </span>
          )}
        </div>
      );
    }

    return (
      <div
        key={idx}
        className={`relative overflow-hidden rounded-[4px] bg-gradient-to-br from-[#162E21] to-[#0D1C14] border border-[#DFC388]/25 flex flex-col items-center justify-center p-2 text-center ${extraClass}`}
      >
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0B1710]/80 border border-[#DFC388]/40 text-[#DFC388]">
          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
        </span>
        <span className="mt-1.5 text-[10px] font-medium text-[#F5F1E8]/85 line-clamp-1">
          {tile.title}
        </span>
      </div>
    );
  };

  return (
    <div className="relative w-full h-full matte-forest-deep text-[#F5F1E8] flex flex-col p-2.5 sm:p-3 overflow-hidden select-none">
      {/* Folder tab strip */}
      <div className="relative z-10 flex items-end justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-t-md bg-[#162D20] border border-b-0 border-[#DFC388]/35 text-[#DFC388]">
          <FolderOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span className="text-[9px] font-semibold tracking-[0.1em] uppercase truncate max-w-[120px]">
            {categoryLabel || title}
          </span>
        </div>
        <span className="pb-0.5 text-[10px] font-medium text-[#C4D0C8] shrink-0">
          {countLabel}
        </span>
      </div>

      {/* Folder body with album collage thumbnail */}
      <div className="relative z-10 flex-1 min-h-0 rounded-b-lg rounded-tr-lg border border-[#DFC388]/30 bg-[#0B1710]/90 p-1 overflow-hidden">
        {tiles.length >= 4 ? (
          <div className="grid grid-cols-2 grid-rows-2 gap-1 w-full h-full">
            {tiles.map((tile, idx) => renderTile(tile, idx))}
          </div>
        ) : tiles.length === 3 ? (
          <div className="grid grid-cols-2 grid-rows-2 gap-1 w-full h-full">
            {renderTile(tiles[0], 0, 'row-span-2')}
            {renderTile(tiles[1], 1)}
            {renderTile(tiles[2], 2)}
          </div>
        ) : tiles.length === 2 ? (
          <div className="grid grid-cols-2 gap-1 w-full h-full">
            {renderTile(tiles[0], 0)}
            {renderTile(tiles[1], 1)}
          </div>
        ) : tiles.length === 1 ? (
          <div className="grid grid-cols-3 grid-rows-2 gap-1 w-full h-full">
            {renderTile(tiles[0], 0, 'col-span-2 row-span-2')}
            <div className="rounded-[4px] bg-[#13261C] border border-[#DFC388]/20 flex items-center justify-center">
              {isVideo ? (
                <Film className="w-3.5 h-3.5 text-[#DFC388]/55" aria-hidden="true" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 text-[#DFC388]/55" aria-hidden="true" />
              )}
            </div>
            <div className="rounded-[4px] bg-[#102118] border border-[#DFC388]/15 flex items-center justify-center">
              {isVideo ? (
                <Video className="w-3.5 h-3.5 text-[#DFC388]/45" aria-hidden="true" />
              ) : (
                <Images className="w-3.5 h-3.5 text-[#DFC388]/45" aria-hidden="true" />
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-5 grid-rows-2 gap-1 w-full h-full">
            <div className="col-span-3 row-span-2 rounded-[4px] bg-gradient-to-br from-[#173022] to-[#0E1E15] border border-[#DFC388]/25 flex flex-col items-center justify-center gap-1.5 p-2 text-center">
              <div className="w-8 h-8 rounded-lg bg-[#0B1710]/85 border border-[#DFC388]/35 flex items-center justify-center text-[#DFC388] transition-transform duration-300 group-hover:scale-105">
                {isVideo ? (
                  <Film className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <FolderOpen className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
              <span className="text-[10px] font-medium text-[#D8C393] tracking-[0.03em] line-clamp-1">
                {title}
              </span>
            </div>
            <div className="col-span-2 rounded-[4px] bg-[#12251B] border border-[#DFC388]/20 flex items-center justify-center">
              {isVideo ? (
                <Play className="w-3.5 h-3.5 text-[#DFC388]/65" aria-hidden="true" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 text-[#DFC388]/60" aria-hidden="true" />
              )}
            </div>
            <div className="col-span-2 rounded-[4px] bg-[#0F2017] border border-[#DFC388]/15 flex items-center justify-center">
              {isVideo ? (
                <Video className="w-3.5 h-3.5 text-[#DFC388]/50" aria-hidden="true" />
              ) : (
                <Images className="w-3.5 h-3.5 text-[#DFC388]/50" aria-hidden="true" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
