import { PrismaClient } from '@prisma/client';
import { ContactResponse } from '../types';

const prisma = new PrismaClient();

export class ContactService {
  async findOrCreateContact(
    email: string | null | undefined,
    phoneNumber: string | null | undefined
  ): Promise<ContactResponse> {
    // Normalize inputs (convert undefined to null, trim strings)
    const normalizedEmail = email?.trim() || null;
    const normalizedPhone = phoneNumber?.trim() || null;

    // Find all contacts that match either email or phoneNumber
    const matchingContacts = await prisma.contact.findMany({
      where: {
        deletedAt: null,
        OR: [
          ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
          ...(normalizedPhone ? [{ phoneNumber: normalizedPhone }] : []),
        ],
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    if (matchingContacts.length === 0) {
      // No matching contacts found, create a new primary contact
      const newContact = await prisma.contact.create({
        data: {
          email: normalizedEmail,
          phoneNumber: normalizedPhone,
          linkPrecedence: 'primary',
        },
      });

      return {
        primaryContatctId: newContact.id,
        emails: newContact.email ? [newContact.email] : [],
        phoneNumbers: newContact.phoneNumber ? [newContact.phoneNumber] : [],
        secondaryContactIds: [],
      };
    }

    // Find all primary contacts that are linked to the matching contacts
    // (either directly or through secondary contacts)
    const primaryIds = new Set<number>();
    
    for (const contact of matchingContacts) {
      if (contact.linkPrecedence === 'primary') {
        primaryIds.add(contact.id);
      } else if (contact.linkedId) {
        primaryIds.add(contact.linkedId);
      }
    }

    // Fetch all primary contacts
    const allPrimaries = await prisma.contact.findMany({
      where: {
        id: { in: Array.from(primaryIds) },
        deletedAt: null,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Determine the actual primary (oldest one)
    const actualPrimary = allPrimaries[0];

    // If we have multiple primaries, we need to link them
    if (allPrimaries.length > 1) {
      // The oldest one stays primary, others become secondary
      for (let i = 1; i < allPrimaries.length; i++) {
        const otherPrimary = allPrimaries[i];
        
        // Convert other primary to secondary
        await prisma.contact.update({
          where: { id: otherPrimary.id },
          data: {
            linkedId: actualPrimary.id,
            linkPrecedence: 'secondary',
          },
        });

        // Update all contacts linked to the old primary to point to the new primary
        await prisma.contact.updateMany({
          where: { linkedId: otherPrimary.id },
          data: { linkedId: actualPrimary.id },
        });
      }
    }

    // Get all contacts linked to the actual primary (including the primary itself)
    const allLinkedContacts = await prisma.contact.findMany({
      where: {
        deletedAt: null,
        OR: [
          { id: actualPrimary.id },
          { linkedId: actualPrimary.id },
        ],
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Check if we need to create a new secondary contact
    const hasNewInfo = 
      (normalizedEmail && !allLinkedContacts.some(c => c.email === normalizedEmail)) ||
      (normalizedPhone && !allLinkedContacts.some(c => c.phoneNumber === normalizedPhone));

    // Check if there's an exact match (same email AND phone)
    const exactMatch = allLinkedContacts.find(
      (c) => c.email === normalizedEmail && c.phoneNumber === normalizedPhone
    );

    if (!exactMatch && hasNewInfo) {
      // Create a new secondary contact
      await prisma.contact.create({
        data: {
          email: normalizedEmail,
          phoneNumber: normalizedPhone,
          linkedId: actualPrimary.id,
          linkPrecedence: 'secondary',
        },
      });

      // Refresh the linked contacts list
      const updatedLinkedContacts = await prisma.contact.findMany({
        where: {
          deletedAt: null,
          OR: [
            { id: actualPrimary.id },
            { linkedId: actualPrimary.id },
          ],
        },
        orderBy: {
          createdAt: 'asc',
        },
      });
      return this.buildResponse(updatedLinkedContacts);
    }

    return this.buildResponse(allLinkedContacts);
  }

  private buildResponse(contacts: any[]): ContactResponse {
    const primary = contacts.find((c) => c.linkPrecedence === 'primary') || contacts[0];
    const secondaries = contacts.filter((c) => c.id !== primary.id);

    // Collect unique emails (primary first)
    const emails = new Set<string>();
    if (primary.email) emails.add(primary.email);
    secondaries.forEach((c) => {
      if (c.email) emails.add(c.email);
    });

    // Collect unique phone numbers (primary first)
    const phoneNumbers = new Set<string>();
    if (primary.phoneNumber) phoneNumbers.add(primary.phoneNumber);
    secondaries.forEach((c) => {
      if (c.phoneNumber) phoneNumbers.add(c.phoneNumber);
    });

    return {
      primaryContatctId: primary.id,
      emails: Array.from(emails),
      phoneNumbers: Array.from(phoneNumbers),
      secondaryContactIds: secondaries.map((c) => c.id),
    };
  }
}

