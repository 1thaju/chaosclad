/**
 * A ~24px-wide JPEG of the sequence's first frame, inlined as base64.
 * Painted instantly (no network round-trip) behind the canvas so
 * there is never a blank/white flash before the real frame decodes —
 * it's covered by a CSS blur to hide the low resolution.
 */
export const posterPlaceholder =
  'data:image/jpeg;base64,/9j//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABtAAEBAQEAAAAAAAAAAAAAAAAHBQMGAQEBAQAAAAAAAAAAAAAAAAACAAEQAAICAQQBAwQDAQAAAAAAAAIBAwQFABESBiEiBwhSFDETMxVRIxEAAQQCAwEAAAAAAAAAAAAAAQASMQJhURFBMrH/wAARCAAOABgDASIAAhEAAxEA/9oADAMBAAIRAxEAPwBIzGdHDdS6iZXIKe1XG2UcsyiI/tqcJOMEUkfPmi2Id2mvD/OuBzfae5ye/uUqY3sEKCLrk8xYuRkqZocGc8deeNf8ZNrUokMzMmm/p8alfKaYIeq+1hSCcg/YWVxE3G/VQx48hLZ7GO+4+GvHlaLLV67XG1kSvXpMjJN/XyXXMYynWsU99mxkT9IpBx34sfGo2PPownWxbODPabfjx2PN5H2z7niLthzVsJQkr0gNbTVHNQtlNVfj+OMwTBNvg2Qr0pLU79sv1PWPxZyMlvpXuZUSJRw0xsJnI5JGc1G8JtlxX5/WnrbYv91rjtEk7+r/2Q==';
