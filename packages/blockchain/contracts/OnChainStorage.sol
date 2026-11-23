
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract OnChainStorage {
    struct StoredData {
        bytes content;
        address owner;
        uint256 createdAt;
    }

    mapping(bytes32 => StoredData) private storedData;

    event DataStored(
        bytes32 indexed dataId,
        address indexed owner,
        uint256 size
    );

    event DataDeleted(bytes32 indexed dataId);

    function store(bytes32 dataId, bytes calldata content) external {
        require(dataId != bytes32(0), "Invalid data ID");
        require(content.length > 0, "Empty content");
        require(storedData[dataId].owner == address(0), "ID already exists");

        storedData[dataId] = StoredData({
            content: content,
            owner: msg.sender,
            createdAt: block.timestamp
        });

        emit DataStored(dataId, msg.sender, content.length);
    }

    function retrieve(bytes32 dataId) external view returns (bytes memory) {
        require(storedData[dataId].owner != address(0), "Data not found");
        return storedData[dataId].content;
    }

    function deleteData(bytes32 dataId) external {
        require(storedData[dataId].owner == msg.sender, "Not the owner");

        delete storedData[dataId];

        emit DataDeleted(dataId);
    }

    function getMetadata(bytes32 dataId)
        external
        view
        returns (address owner, uint256 size, uint256 createdAt)
    {
        StoredData storage data = storedData[dataId];
        require(data.owner != address(0), "Data not found");

        return (data.owner, data.content.length, data.createdAt);
    }
}
