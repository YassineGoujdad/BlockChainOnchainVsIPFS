
 // SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract IPFSStorage {
    struct FileMetadata {
        string cid;
        address owner;
        uint256 createdAt;
    }

    mapping(bytes32 => FileMetadata) private files;

    event CIDStored(
        bytes32 indexed fileId,
        address indexed owner,
        string cid
    );

    event CIDDeleted(bytes32 indexed fileId);

    function storeCID(bytes32 fileId, string calldata cid) external {
        require(fileId != bytes32(0), "Invalid file ID");
        require(bytes(cid).length > 0, "Empty CID");
        require(files[fileId].owner == address(0), "File already exists");

        files[fileId] = FileMetadata({
            cid: cid,
            owner: msg.sender,
            createdAt: block.timestamp
        });

        emit CIDStored(fileId, msg.sender, cid);
    }

    function retrieveCID(bytes32 fileId) external view returns (string memory) {
        require(files[fileId].owner != address(0), "File not found");
        return files[fileId].cid;
    }

    function deleteCID(bytes32 fileId) external {
        require(files[fileId].owner == msg.sender, "Not the owner");

        delete files[fileId];

        emit CIDDeleted(fileId);
    }

    function getMetadata(bytes32 fileId)
        external
        view
        returns (address owner, uint256 createdAt)
    {
        FileMetadata storage file = files[fileId];
        require(file.owner != address(0), "File not found");

        return (file.owner, file.createdAt);
    }
}
