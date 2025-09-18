export type SessionInfo = {
	sessionID: string;
	metadata: SessionMetadata;
};

export type SessionMetadata = {
	name: string;
	contactInfo: ContactInfo;
};

export type ContactInfo = {
	email: string;
	instagram: string;
};
