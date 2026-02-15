/**
 * Global type definitions to satisfy TypeScript compiler for AssemblyScript types.
 * These types are built-in to AssemblyScript but unknown to TypeScript.
 */

// Signed integers
type i8 = number;
type i16 = number;
type i32 = number;

// Unsigned integers
type u8 = number;
type u16 = number;
type u32 = number;

// Note: i64/u64 are typically handled via BigInt in The Graph, 
// but defining them here as number helps suppress editor errors if used casually.
type i64 = number;
type u64 = number;
