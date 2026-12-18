import { handleTeamGamesRequest } from './team-games.server';
import { handleCaseSharingRequest } from './case-sharing.server';
import { handleBrochureSharingRequest } from './brochure-sharing.server';
import { createBrochurePublicGateway } from './brochure-public';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHubGateway } from './hub-gateway';
import { hubSourcePath } from './hub-files';
import { verifyHubIdentity } from './hub-auth.server';
import { createWalletPublicGateway } from './wallet-public';
import { handleWalletSharingRequest } from './wallet-sharing.server';
import { createRoiPublicGateway } from './roi-public';
import { createPartnerPublicGateway } from './partner-public';
import { handlePartnerMailRequest } from './partner-mail.server';
import { handleHubWelcomeRequest } from './hub-welcome.server';
import { handleHubEntryRequest } from './hub-entry.server';
import { handleHubUsageRequest } from './hub-usage.server';
import { handleRoiSharingRequest } from './roi-sharing.server';
import { handleCommercialGuidesRequest } from './commercial-guides.server';
import { handleAcademyRequest } from './academy-sync.server';
import { handleAcademyProgressRequest } from './academy-progress.server';
import { handleNotionOAuthRequest } from './academy-notion-oauth.server';

// Private files are deliberately outside Nitro's public directory/CDN.
const packaged = resolve(process.cwd(), 'private-hub');
const packagedContent = existsSync(packaged);
const contentRoot = packagedContent ? packaged : resolve(process.cwd(), '..');
const read = (path: string) => readFile(resolve(contentRoot, packagedContent ? path : hubSourcePath(path)));
const publicBrochure = createBrochurePublicGateway(read);
const publicWallet = createWalletPublicGateway(read);
const publicRoi = createRoiPublicGateway(read);
const publicPartners = createPartnerPublicGateway(read);
const privateHub = createHubGateway({ verify: verifyHubIdentity,
  publicOrigin: process.env['RENDER_EXTERNAL_URL'], read });
export async function handleHubRequest(request: Request) {
  return await handleTeamGamesRequest(request) ?? await handleHubUsageRequest(request) ?? await handleCaseSharingRequest(request) ?? await handleAcademyProgressRequest(request) ?? await handleBrochureSharingRequest(request) ?? await publicBrochure(request) ?? await handleWalletSharingRequest(request) ?? await publicWallet(request) ?? await handleRoiSharingRequest(request) ?? await handleHubEntryRequest(request) ?? await handleHubWelcomeRequest(request) ?? await handleCommercialGuidesRequest(request) ?? await handleNotionOAuthRequest(request) ?? await handleAcademyRequest(request) ?? await handlePartnerMailRequest(request) ?? await publicRoi(request) ?? await publicPartners(request) ?? privateHub(request);
}
