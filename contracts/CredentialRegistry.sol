// SPDX-License-Identifier: MIT 
pragma solidity ^0.8.20;

contract CredentialRegistry {

    // Roles
    address public admin;                       
    mapping(address => bool) public isIssuer;   

    //  data model
    enum Status { None, Pending, Valid, Suspended, Revoked, Rejected, Replaced }

    struct Credential {
        address issuer;
        uint64 issuedAt;
        Status status;
    }

    mapping(bytes32 => Credential) private credentials;
    mapping(bytes32 => bytes32) public replacedBy;
    event IssuerAdded(address indexed issuer);
    event IssuerRemoved(address indexed issuer);
    event CredentialSubmitted(bytes32 indexed credentialHash, address indexed issuer);
    event CredentialApproved(bytes32 indexed credentialHash, address indexed admin);
    event CredentialRejected(bytes32 indexed credentialHash, address indexed admin, string reason);
    event CredentialSuspended(bytes32 indexed credentialHash, address indexed by);
    event CredentialReinstated(bytes32 indexed credentialHash, address indexed by);
    event CredentialRevoked(bytes32 indexed credentialHash, address indexed by, string reason);
    event CredentialReplaced(bytes32 indexed oldHash, bytes32 indexed newHash, address indexed by);
    
    error NotAdmin();
    error NotIssuer();
    error ZeroAddress();
    error AlreadyIssuer();
    error NotAnIssuer();
    error InvalidHash();
    error CredentialAlreadyExists();
    error CredentialNotFound();
    error InvalidStatusTransition(Status current);
    error NotAuthorized();
    constructor() {
        admin = msg.sender;
    }

   
    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    modifier onlyIssuer() {
        if (!isIssuer[msg.sender]) revert NotIssuer();
        _;
    }

  
    function addIssuer(address issuer) external onlyAdmin {
        if (issuer == address(0)) revert ZeroAddress();
        if (isIssuer[issuer]) revert AlreadyIssuer();
        isIssuer[issuer] = true;
        emit IssuerAdded(issuer);
    }

    function removeIssuer(address issuer) external onlyAdmin {
        if (!isIssuer[issuer]) revert NotAnIssuer();
        isIssuer[issuer] = false;
        emit IssuerRemoved(issuer);
   
    }

    // Submit a new credential
    function submitCredential(bytes32 credentialHash) external onlyIssuer {
        if (credentialHash == bytes32(0)) revert InvalidHash();

        if (credentials[credentialHash].status != Status.None)
            revert CredentialAlreadyExists();

        credentials[credentialHash] = Credential({
            issuer: msg.sender,
            issuedAt: 0,
            status: Status.Pending
        });

        emit CredentialSubmitted(credentialHash, msg.sender);
    }

    // Approve a pending credential
    function approveCredential(bytes32 credentialHash) external onlyAdmin {
        Credential storage credential = credentials[credentialHash];

        if (credential.status == Status.None)
            revert CredentialNotFound();

        if (credential.status != Status.Pending)
            revert InvalidStatusTransition(credential.status);

        credential.status = Status.Valid;
        credential.issuedAt = uint64(block.timestamp);

        emit CredentialApproved(credentialHash, msg.sender);
    }
    // Reject a pending credential
    function rejectCredential(bytes32 credentialHash, string calldata reason) external onlyAdmin {
        Credential storage credential = credentials[credentialHash];

        if (credential.status == Status.None)
            revert CredentialNotFound();

        if (credential.status != Status.Pending)
            revert InvalidStatusTransition(credential.status);

        credential.status = Status.Rejected;

        emit CredentialRejected(credentialHash, msg.sender, reason);
    }
    // Verify whether a credential is valid
    function verifyCredential(bytes32 credentialHash) external view returns (bool) {
        return credentials[credentialHash].status == Status.Valid;
    }
    // Suspend a valid credential
    function suspendCredential(bytes32 credentialHash) external onlyAdmin {
        Credential storage credential = credentials[credentialHash];

        if (credential.status == Status.None)
            revert CredentialNotFound();

        if (credential.status != Status.Valid)
            revert InvalidStatusTransition(credential.status);

        credential.status = Status.Suspended;

        emit CredentialSuspended(credentialHash, msg.sender);
    }
}