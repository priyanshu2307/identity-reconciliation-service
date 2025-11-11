import { Request, Response } from 'express';
import { ContactService } from '../services/contact.service';
import { IdentifyRequest, IdentifyResponse } from '../types';

const contactService = new ContactService();

export async function identifyContact(req: Request, res: Response): Promise<void> {
  try {
    const { email, phoneNumber }: IdentifyRequest = req.body;

    // Validate that at least one of email or phoneNumber is provided
    if (!email && !phoneNumber) {
      res.status(400).json({
        error: 'Either email or phoneNumber must be provided',
      });
      return;
    }

    const result = await contactService.findOrCreateContact(email, phoneNumber);

    const response: IdentifyResponse = {
      contact: result,
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error in identifyContact:', error);
    res.status(500).json({
      error: 'Internal server error',
    });
  }
}

