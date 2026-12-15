// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract CredentialRegistry {
    // Roles
    address public admin;
    mapping(address => bool) public isIssuer;
    address public pendingAdmin;

    //  data model
    enum Status {
        None,
        Pending,
        Valid,
        Suspended,
        Revoked,
        Rejected,
        Replaced
    }

    // Gas: 20 + 8 + 1 = 29 bytes, so all fields share one 32-byte storage slot
    struct Credential {
        address issuer;
        uint64 issuedAt;
        Status status;
    }

    mapping(bytes32 => Credential) private credentials;

    mapping(bytes32 => bytes32) public replacedBy;
    event IssuerAdded(address indexed issuer);
    event IssuerRemoved(address indexed issuer);
    event CredentialSubmitted(
        bytes32 indexed credentialHash,
        address indexed issuer
    );
    event CredentialApproved(
        bytes32 indexed credentialHash,
        address indexed admin
    );
    event CredentialRejected(
        bytes32 indexed credentialHash,
        address indexed admin,
        string reason
    );
    event CredentialSuspended(
        bytes32 indexed credentialHash,
        address indexed by
    );
    event CredentialReinstated(
        bytes32 indexed credentialHash,
        address indexed by
    );
    event CredentialRevoked(
        bytes32 indexed credentialHash,
        address indexed by,
        string reason
    );
    event CredentialReplaced(
        bytes32 indexed oldHash,
        bytes32 indexed newHash,
        address indexed by
    );
    event AdminTransferStarted(
        address indexed current,
        address indexed pending
    );
    event AdminTransferred(address indexed oldAdmin, address indexed newAdmin);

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

        if (credential.status == Status.None) revert CredentialNotFound();

        if (credential.status != Status.Pending)
            revert InvalidStatusTransition(credential.status);

        credential.status = Status.Valid;
        credential.issuedAt = uint64(block.timestamp);

        emit CredentialApproved(credentialHash, msg.sender);
    }
    // Reject a pending credential
    function rejectCredential(
        bytes32 credentialHash,
        string calldata reason
    ) external onlyAdmin {
        Credential storage credential = credentials[credentialHash];

        if (credential.status == Status.None) revert CredentialNotFound();

        if (credential.status != Status.Pending)
            revert InvalidStatusTransition(credential.status);

        credential.status = Status.Rejected;

        emit CredentialRejected(credentialHash, msg.sender, reason);
    }
    // Verify whether a credential is valid
    function verifyCredential(
        bytes32 credentialHash
    ) external view returns (bool) {
        return credentials[credentialHash].status == Status.Valid;
    }
    // Suspend a valid credential
    function suspendCredential(bytes32 credentialHash) external onlyAdmin {
        Credential storage credential = credentials[credentialHash];

        if (credential.status == Status.None) revert CredentialNotFound();

        if (credential.status != Status.Valid)
            revert InvalidStatusTransition(credential.status);

        credential.status = Status.Suspended;

        emit CredentialSuspended(credentialHash, msg.sender);
    }

    // Reinstate a suspended credential
    function reinstateCredential(bytes32 credentialHash) external onlyAdmin {
        Credential storage credential = credentials[credentialHash];

        if (credential.status == Status.None) revert CredentialNotFound();

        if (credential.status != Status.Suspended)
            revert InvalidStatusTransition(credential.status);

        credential.status = Status.Valid;

        emit CredentialReinstated(credentialHash, msg.sender);
    }

    // Revoke a credential permanently (admin or the original issuer)
    function revokeCredential(
        bytes32 credentialHash,
        string calldata reason
    ) external {
        Credential storage credential = credentials[credentialHash];
        // Gas: read the status from storage once, then reuse it
        Status current = credential.status;

        if (current == Status.None) revert CredentialNotFound();

            bool isActiveIssuer = (msg.sender == credential.issuer) &&
            isIssuer[msg.sender];

        if (msg.sender != admin && !isActiveIssuer) revert NotAuthorized();

        if (current != Status.Valid && current != Status.Suspended)
            revert InvalidStatusTransition(current);

        credential.status = Status.Revoked;

        emit CredentialRevoked(credentialHash, msg.sender, reason);
    }

    // Replace a credential with a corrected one
    function replaceCredential(
        bytes32 oldHash,
        bytes32 newHash
    ) external onlyAdmin {
        if (newHash == bytes32(0)) revert InvalidHash();

        Credential storage oldCred = credentials[oldHash];
        // Gas: read the status from storage once, then reuse it
        Status current = oldCred.status;

        if (current == Status.None) revert CredentialNotFound();

        if (current != Status.Valid && current != Status.Suspended)
            revert InvalidStatusTransition(current);

        if (credentials[newHash].status != Status.None)
            revert CredentialAlreadyExists();

        oldCred.status = Status.Replaced;
        replacedBy[oldHash] = newHash;

        credentials[newHash] = Credential({
            issuer: oldCred.issuer,
            issuedAt: uint64(block.timestamp),
            status: Status.Valid
        });

        emit CredentialReplaced(oldHash, newHash, msg.sender);
    }

    // Read full credential data
    function getCredential(
        bytes32 credentialHash
    ) external view returns (address issuer, uint64 issuedAt, Status status) {
        Credential storage credential = credentials[credentialHash];

        if (credential.status == Status.None) revert CredentialNotFound();

        return (credential.issuer, credential.issuedAt, credential.status);
    }

    // Two-step admin transfer: current admin proposes, new admin accepts
    function transferAdmin(address newAdmin) external onlyAdmin {
        if (newAdmin == address(0)) revert ZeroAddress();
        pendingAdmin = newAdmin;
        emit AdminTransferStarted(msg.sender, newAdmin);
    }

    function acceptAdmin() external {
        if (msg.sender != pendingAdmin) revert NotAuthorized();
        address oldAdmin = admin;
        admin = msg.sender;
        pendingAdmin = address(0);
        emit AdminTransferred(oldAdmin, msg.sender);
    }
}
