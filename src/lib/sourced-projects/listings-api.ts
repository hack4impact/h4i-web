import type {
  CauseArea,
  ClaimStatus,
  LinkType,
  SourcedProjectStatus,
} from "@prisma/client";
import type { GraphQLRequest } from "@/lib/graphql/request";

export const LISTINGS_PAGE_SIZE = 12;

// Typed wrapper for the listings queries and mutations. Field lists and result
// types live together so a query change shows up as a type error in the UI.

const SUMMARY_FIELDS = /* GraphQL */ `
  id
  title
  description
  causeArea
  coverImageUrl
  status
  postedAt
  lastVerifiedAt
  sourcingChapter { id name }
  contact { clientOrgName }
`;

const CLAIM_FIELDS = /* GraphQL */ `
  id
  status
  message
  requestedAt
  resolvedAt
  claimingChapter { id name }
`;

const CLAIMS_QUERY = /* GraphQL */ `
  query Claims($direction: ClaimDirection!, $status: ClaimStatus) {
    claims(direction: $direction, status: $status) {
      ${CLAIM_FIELDS}
      listing { id title status sourcingChapter { id name } }
    }
  }
`;

const REQUEST_CLAIM = /* GraphQL */ `
  mutation RequestClaim($listingId: ID!, $message: String) {
    requestClaim(listingId: $listingId, message: $message) {
      id
    }
  }
`;

// approveClaim, rejectClaim, withdrawClaim, and abandonClaim share a shape.
const resolveClaimMutation = (name: string) => /* GraphQL */ `
  mutation ResolveClaim($id: ID!) {
    ${name}(id: $id) { id }
  }
`;

const LISTINGS_QUERY = /* GraphQL */ `
  query Listings(
    $first: Int
    $after: String
    $filter: ListingFilter
    $search: String
  ) {
    listings(first: $first, after: $after, filter: $filter, search: $search) {
      nodes { ${SUMMARY_FIELDS} }
      pageInfo { hasNextPage endCursor }
      totalCount
    }
  }
`;

const LISTING_QUERY = /* GraphQL */ `
  query Listing($id: ID!) {
    listing(id: $id) {
      ${SUMMARY_FIELDS}
      description
      scope
      techContext
      handoffNotes
      links { id label url linkType }
      contact {
        clientOrgName
        clientContactName
        clientContactEmail
        clientContactPhone
        partnerNotes
      }
      activeClaim { ${CLAIM_FIELDS} }
    }
  }
`;

const CHAPTERS_QUERY = /* GraphQL */ `
  query Chapters {
    chapters {
      id
      name
    }
  }
`;

const CREATE_LISTING = /* GraphQL */ `
  mutation CreateListing($input: CreateListingInput!) {
    createListing(input: $input) {
      id
    }
  }
`;

const UPDATE_LISTING = /* GraphQL */ `
  mutation UpdateListing($id: ID!, $input: UpdateListingInput!) {
    updateListing(id: $id, input: $input) {
      id
    }
  }
`;

const WITHDRAW_LISTING = /* GraphQL */ `
  mutation WithdrawListing($id: ID!) {
    withdrawListing(id: $id) {
      id
    }
  }
`;

export type Chapter = { id: string; name: string };

export type ListingSummary = {
  id: string;
  title: string;
  description: string;
  causeArea: CauseArea;
  coverImageUrl: string | null;
  status: SourcedProjectStatus;
  postedAt: string;
  lastVerifiedAt: string;
  sourcingChapter: Chapter;
  // Null unless the viewer is a chapter leader or admin.
  contact: { clientOrgName: string } | null;
};

export type ListingContact = {
  clientOrgName: string;
  clientContactName: string;
  clientContactEmail: string;
  clientContactPhone: string | null;
  partnerNotes: string | null;
};

export type ListingLink = { label: string; url: string; linkType: LinkType };

export type ListingDetail = Omit<ListingSummary, "contact"> & {
  description: string;
  scope: string;
  techContext: string | null;
  handoffNotes: string;
  links: (ListingLink & { id: string })[];
  contact: ListingContact | null;
  // The pending or approved claim, if any.
  activeClaim: Claim | null;
};

export type Claim = {
  id: string;
  status: ClaimStatus;
  message: string | null;
  requestedAt: string;
  resolvedAt: string | null;
  claimingChapter: Chapter;
};

export type ClaimWithListing = Claim & {
  listing: {
    id: string;
    title: string;
    status: SourcedProjectStatus;
    sourcingChapter: Chapter;
  };
};

export type ClaimDirection = "INCOMING" | "OUTGOING";
export type ClaimAction = "approve" | "reject" | "withdraw" | "abandon";

export type ListingsPage = {
  nodes: ListingSummary[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  totalCount: number;
};

export type ListingFilter = {
  status?: SourcedProjectStatus;
  statusIn?: SourcedProjectStatus[];
  causeArea?: CauseArea;
  sourcingChapterId?: string;
};

export type ListingsQuery = { filter?: ListingFilter; search?: string };

// The fields a chapter edits. `sourcingChapterId` is only sent on create.
export type ListingInput = ListingContact & {
  title: string;
  description: string;
  scope: string;
  causeArea: CauseArea;
  techContext: string | null;
  coverImageUrl: string | null;
  handoffNotes: string;
  links: ListingLink[];
};

export function createListingsApi(request: GraphQLRequest) {
  return {
    async listings({
      first = LISTINGS_PAGE_SIZE,
      after = null,
      filter,
      search,
    }: ListingsQuery & { first?: number; after?: string | null } = {}) {
      const data = await request<{ listings: ListingsPage }>(LISTINGS_QUERY, {
        first,
        after,
        filter,
        search,
      });
      return data.listings;
    },

    async listing(id: string) {
      const data = await request<{ listing: ListingDetail | null }>(
        LISTING_QUERY,
        { id }
      );
      return data.listing;
    },

    async chapters() {
      const data = await request<{ chapters: Chapter[] }>(CHAPTERS_QUERY);
      return data.chapters;
    },

    async createListing(
      input: ListingInput & { sourcingChapterId?: string | null }
    ) {
      const data = await request<{ createListing: { id: string } }>(
        CREATE_LISTING,
        { input }
      );
      return data.createListing;
    },

    async updateListing(id: string, input: ListingInput) {
      const data = await request<{ updateListing: { id: string } }>(
        UPDATE_LISTING,
        { id, input }
      );
      return data.updateListing;
    },

    // An update with no changes; the API stamps lastVerifiedAt on every update.
    async verifyListing(id: string) {
      const data = await request<{ updateListing: { id: string } }>(
        UPDATE_LISTING,
        { id, input: {} }
      );
      return data.updateListing;
    },

    async withdrawListing(id: string) {
      const data = await request<{ withdrawListing: { id: string } }>(
        WITHDRAW_LISTING,
        { id }
      );
      return data.withdrawListing;
    },

    async claims(direction: ClaimDirection, status?: ClaimStatus) {
      const data = await request<{ claims: ClaimWithListing[] }>(CLAIMS_QUERY, {
        direction,
        status,
      });
      return data.claims;
    },

    async requestClaim(listingId: string, message: string | null) {
      const data = await request<{ requestClaim: { id: string } }>(
        REQUEST_CLAIM,
        { listingId, message }
      );
      return data.requestClaim;
    },

    async resolveClaim(id: string, action: ClaimAction) {
      const field = `${action}Claim`;
      const data = await request<Record<string, { id: string }>>(
        resolveClaimMutation(field),
        { id }
      );
      return data[field];
    },
  };
}
