import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

// Enable CORS for all responses
const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // Use a specific domain in production
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Handle preflight OPTIONS request
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

// Add a simple UUID generator
function generateUUID() {
  // RFC4122 version 4 compliant UUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0,
      v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const cloudinaryUpload = async (fileBase64, fileName = 'resume') => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  const uuidFileName = generateUUID();
  const formData = new FormData();
  formData.append('file', fileBase64);
  // Use a valid upload preset name from your Cloudinary dashboard
  formData.append('upload_preset', 'ml_default');
  formData.append('public_id', uuidFileName);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!res.ok) {
    let errorText = '';
    try {
      errorText = await res.text();
    } catch (e) {
      errorText = 'Unable to read error response';
    }
    console.error('Cloudinary upload failed:', errorText);
    throw new Error('Cloudinary upload failed');
  }
  const data = await res.json();
  return data.secure_url;
};

export async function POST(request) {
  try {
    const data = await request.json();
    const formData = data;

    const client = await clientPromise;
    const db = client.db('study-arena');

    let collection;
    let processedData = { ...formData, dateAdded: new Date() };

    // Detect form type by unique field existence
    if (formData['hire-name']) {
      collection = db.collection('hire-requests');
      processedData = {
        name: formData['hire-name'],
        email: formData['hire-email'],
        phone: formData['hire-phone'],
        subject: formData['hire-subject'],
        subjectOther: formData['hire-subject-other'],
        class: formData['hire-class'],
        classOther: formData['hire-class-other'],
        board: formData['hire-board'],
        boardOther: formData['hire-board-other'],
        genderPref: formData['hire-gender-pref'],
        experienceReq: formData['hire-experience-req'],
        qualificationPref: formData['hire-qualification-pref'],
        qualificationPrefOther: formData['hire-qualification-pref-other'],
        availability: formData['hire-availability'],
        dateAdded: new Date(),
      };
    } else if (formData['tutor-name']) {
      collection = db.collection('tutor-applications');
      let resumeUrl = '';
      if (formData['tutor-resume-base64']) {
        try {
          // Use file name if provided for better Cloudinary management
          const fileName = formData['tutor-resume-name'] || 'resume';
          resumeUrl = await cloudinaryUpload(
            formData['tutor-resume-base64'],
            fileName
          );
        } catch (e) {
          console.error('Cloudinary upload error:', e);
          resumeUrl = '';
        }
      }
      processedData = {
        name: formData['tutor-name'],
        email: formData['tutor-email'],
        phone: formData['tutor-phone'],
        altPhone: formData['tutor-alt-phone'],
        subjects: formData['tutor-subjects'],
        experience: formData['tutor-experience'],
        highestQualification: formData['tutor-highest-qualification'],
        university: formData['tutor-university'],
        teachingGrades: formData['tutor-teaching-grades'],
        teachingGradesOther: formData['tutor-teaching-grades-other'],
        boardExpertise: formData['tutor-board-expertise'],
        boardExpertiseOther: formData['tutor-board-expertise-other'],
        availability: formData['tutor-availability'],
        teachingMode: formData['tutor-teaching-mode'],
        aboutMe: formData['tutor-about-me'],
        resumeUrl, // store the Cloudinary URL
        dateAdded: new Date(),
      };
    } else {
      collection = db.collection('contact-messages');
      processedData = {
        name: formData['name'],
        email: formData['email'],
        phone: formData['phone'],
        message: formData['message'],
        dateAdded: new Date(),
      };
    }

    const result = await collection.insertOne(processedData);

    if (result.acknowledged) {
      return NextResponse.json(
        {
          success: true,
          message: 'Form submission stored successfully',
          id: result.insertedId,
        },
        { headers: corsHeaders }
      );
    } else {
      throw new Error('Failed to insert document');
    }
  } catch (error) {
    console.error('Error storing form data:', error);
    return NextResponse.json(
      { error: 'Failed to store form submission' },
      { status: 500, headers: corsHeaders }
    );
  }
}
